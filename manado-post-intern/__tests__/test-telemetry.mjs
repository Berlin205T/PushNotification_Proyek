/**
 * @file test-telemetry.mjs
 * @description Self-contained, zero-dependency integration and unit test suite
 * to validate the updated createStreamingTelemetrySink implementation.
 * 
 * It validates real-time logging, production watermark buffering, child-span
 * flushing autonomy, multi-level nesting, and performance-focused memory retention
 * without using any external testing frameworks.
 * 
 * Usage:
 *   node __tests__/test-telemetry.mjs
 */

import fs from 'fs';
import path from 'path';

// ============================================================================
// COLORFUL LOGGER HELPERS
// ============================================================================
const COLOR = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    magenta: '\x1b[35m',
    bgBlue: '\x1b[44m',
    bgGreen: '\x1b[42m',
    bgRed: '\x1b[41m'
};

const logHeader = (title) => {
    console.log(`\n${COLOR.bright}${COLOR.cyan}=== ${title.toUpperCase()} ===${COLOR.reset}`);
};

const logPass = (desc) => {
    console.log(`  ${COLOR.green}✔ PASS:${COLOR.reset} ${desc}\n`);
};

const logFail = (desc, err) => {
    console.log(`  ${COLOR.red}✘ FAIL:${COLOR.reset} ${desc}`);
    if (err) console.error(`    ${COLOR.red}Error:${COLOR.reset}`, err);
    console.log();
};

// ============================================================================
// DYNAMIC ES MODULE RESOLVER RESOLUTION
// ============================================================================
const originalPath = path.resolve('src/systems/news/infra/adapters.js');
const tempPath = path.resolve('src/systems/news/infra/adapters_temp.mjs');

logHeader("Bootstrapping ES Modules Specifier Resolver");

/** @type {Function} */
let createStreamingTelemetrySink;
/** @type {any} */
let LazyException;

try {
    let code = fs.readFileSync(originalPath, 'utf8');

    // Patch imports to contain standard .js/.mjs specifiers for native Node compatibility
    code = code.replace('from "../core/services"', 'from "../core/services.js"');
    code = code.replace('from "./mapper"', 'from "./mapper.js"');
    code = code.replace('from "./utils"', 'from "./utils.js"');

    fs.writeFileSync(tempPath, code, 'utf8');

    // Import from the correct relative path from __tests__/test-telemetry.mjs to src/systems/...
    const adaptersModule = await import('../src/systems/news/infra/adapters_temp.mjs');
    const utilsModule = await import('../src/systems/news/infra/utils.js');

    createStreamingTelemetrySink = adaptersModule.createStreamingTelemetrySink;
    LazyException = utilsModule.LazyException;

    logPass("Compiled and dynamically loaded adapters.js with patched ESM specifiers!");
} catch (err) {
    logFail("Failed to load news adapters", err);
    process.exit(1);
} finally {
    if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
    }
}

// ============================================================================
// DETERMINISTIC ASSERTION & SANITIZATION HELPERS
// ============================================================================

/**
 * Replaces high-resolution dynamic identifiers and millisecond timestamps with stable 
 * placeholders. This ensures that test assertion outputs remain completely deterministic.
 * 
 * @param {*} val
 * @returns {*}
 */
function sanitize(val) {
    /** @type {Map<string, string>} */
    const idMap = new Map();
    let idCounter = 1;

    function walk(item) {
        if (item === null || item === undefined) {
            return item;
        }
        
        // Heuristic identifier for timestamps (recent Unix epoch milliseconds)
        if (typeof item === 'number' && item > 1000000000000) {
            return '<timestamp>';
        }
        
        if (typeof item === 'string') {
            // Precise matcher for genTelemetryId outputs (e.g. "000000000m3h4k193f")
            if (/^[0-9a-z]{18,22}$/.test(item)) {
                if (!idMap.has(item)) {
                    idMap.set(item, `<id_${idCounter++}>`);
                }
                return idMap.get(item);
            }
            if (item.includes('at ') || item.startsWith('Error:')) {
                return '<stack_trace>';
            }
        }
        
        if (Array.isArray(item)) {
            return item.map(walk);
        }
        
        if (typeof item === 'object') {
            /** @type {Record<string, *>} */
            const sanitizedObj = {};
            const objItem = /** @type {Record<string, *>} */ (item);
            const sortedKeys = Object.keys(objItem).sort();
            for (const key of sortedKeys) {
                if (objItem[key] !== undefined) {
                    sanitizedObj[key] = walk(objItem[key]);
                }
            }
            return sanitizedObj;
        }
        
        return item;
    }
    
    return walk(val);
}

/**
 * Structural deep equality assertion helper.
 * 
 * @param {*} actual
 * @param {*} expected
 * @param {string} [path='root']
 * @returns {void}
 */
function assertDeepEqual(actual, expected, path = 'root') {
    if (typeof actual !== typeof expected) {
        throw new Error(`Type mismatch at ${path}: expected ${typeof expected}, got ${typeof actual}`);
    }
    
    if (actual === null || expected === null || typeof actual !== 'object') {
        if (actual !== expected) {
            throw new Error(`Value mismatch at ${path}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
        }
        return;
    }
    
    const actualKeys = Object.keys(actual).sort();
    const expectedKeys = Object.keys(expected).sort();
    
    if (actualKeys.length !== expectedKeys.length) {
        throw new Error(`Key length mismatch at ${path}: expected keys [${expectedKeys.join(', ')}], got [${actualKeys.join(', ')}]`);
    }
    
    for (let i = 0; i < actualKeys.length; i++) {
        const expectedKey = expectedKeys[i];
        const actualKey = actualKeys[i];
        
        if (actualKey !== expectedKey) {
            throw new Error(`Key mismatch at ${path}: expected key "${expectedKey}", got "${actualKey}"`);
        }
        
        assertDeepEqual(actual[actualKey], expected[expectedKey], `${path}.${actualKey}`);
    }
}

// ============================================================================
// UNIT TEST SUITE DEFINITIONS
// ============================================================================
logHeader("Running Telemetry Sliding Window Unit Tests");

const tests = [
    {
        name: "Test Case 1: Real-time Diagnostics (Watermark = 0)",
        execute: () => {
            /** @type {any[]} */
            const flushes = [];
            const flushCallback = (traceId, spanId, events, exceptions, parentSpanId, rootName) => {
                flushes.push({ traceId, spanId, events, exceptions, parentSpanId, rootName });
            };

            const root = createStreamingTelemetrySink("RootContext", null, flushCallback, 0);
            const child = root.createSpan("GetLatest");

            child.addEvent("add_event_instant_1", { val: "A" });
            child.addEvent("add_event_instant_2", { val: "B" });

            const childTree = child.end();
            const rootTree = root.end();

            return {
                flushes,
                childTree,
                rootTree
            };
        },
        expected: {
            childTree: {
                children: [],
                events: [
                    {
                        eventData: { val: "A" },
                        eventName: "add_event_instant_1",
                        timestampMs: "<timestamp>"
                    },
                    {
                        eventData: { val: "B" },
                        eventName: "add_event_instant_2",
                        timestampMs: "<timestamp>"
                    }
                ],
                exceptions: [],
                parentSpanId: "<id_1>",
                rootName: "GetLatest",
                spanId: "<id_2>",
                traceId: "<id_1>"
            },
            flushes: [
                {
                    events: [],
                    exceptions: [],
                    parentSpanId: null,
                    rootName: "RootContext",
                    spanId: "<id_1>",
                    traceId: "<id_1>"
                },
                {
                    events: [
                        {
                            eventData: { val: "A" },
                            eventName: "add_event_instant_1",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_1>",
                    rootName: "GetLatest",
                    spanId: "<id_2>",
                    traceId: "<id_1>"
                },
                {
                    events: [
                        {
                            eventData: { val: "B" },
                            eventName: "add_event_instant_2",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_1>",
                    rootName: "GetLatest",
                    spanId: "<id_2>",
                    traceId: "<id_1>"
                }
            ],
            rootTree: {
                children: [
                    {
                        children: [],
                        events: [
                            {
                                eventData: { val: "A" },
                                eventName: "add_event_instant_1",
                                timestampMs: "<timestamp>"
                            },
                            {
                                eventData: { val: "B" },
                                eventName: "add_event_instant_2",
                                timestampMs: "<timestamp>"
                            }
                        ],
                        exceptions: [],
                        parentSpanId: "<id_1>",
                        rootName: "GetLatest",
                        spanId: "<id_2>",
                        traceId: "<id_1>"
                    }
                ],
                events: [],
                exceptions: [],
                parentSpanId: null,
                rootName: "RootContext",
                spanId: null,
                traceId: "<id_1>"
            }
        }
    },
    {
        name: "Test Case 2: Production Buffering (Watermark = 2)",
        execute: () => {
            /** @type {any[]} */
            const flushes = [];
            const flushCallback = (traceId, spanId, events, exceptions) => {
                flushes.push({ traceId, spanId, events, exceptions });
            };

            const root = createStreamingTelemetrySink("RootContext", null, flushCallback, 2);
            root.addEvent("event_1");
            root.addEvent("event_2"); // Reaches watermark, triggers immediate flush
            root.addEvent("event_3");

            const rootTree = root.end(); // Flushes remaining event_3

            return {
                flushes,
                rootTree
            };
        },
        expected: {
            flushes: [
                {
                    events: [
                        { eventName: "event_1", timestampMs: "<timestamp>" },
                        { eventName: "event_2", timestampMs: "<timestamp>" }
                    ],
                    exceptions: [],
                    spanId: "<id_1>",
                    traceId: "<id_1>"
                },
                {
                    events: [
                        { eventName: "event_3", timestampMs: "<timestamp>" }
                    ],
                    exceptions: [],
                    spanId: "<id_1>",
                    traceId: "<id_1>"
                }
            ],
            rootTree: {
                rootName: "RootContext",
                traceId: "<id_1>",
                spanId: null,
                parentSpanId: null,
                events: [
                    { eventName: "event_1", timestampMs: "<timestamp>" },
                    { eventName: "event_2", timestampMs: "<timestamp>" },
                    { eventName: "event_3", timestampMs: "<timestamp>" }
                ],
                exceptions: [],
                children: []
            }
        }
    },
    {
        name: "Test Case 3: Contract Verification of childOnSpanEndFn",
        execute: () => {
            /** @type {any[]} */
            const triggeredChildEndData = [];
            const customChildEndCallback = (childData) => {
                triggeredChildEndData.push(childData);
            };

            const parent = createStreamingTelemetrySink("SilentParent", null, null, 50);

            // Create child with a standard context-bubbled callback conforming to JSDoc
            const child = parent.createSpan("diagnostic_child", customChildEndCallback);

            child.addEvent("diagnostic_message");
            child.end();
            parent.end();

            return {
                triggeredChildEndData
            };
        },
        expected: {
            triggeredChildEndData: [
                {
                    rootName: "diagnostic_child",
                    traceId: "<id_1>",
                    spanId: "<id_2>",
                    parentSpanId: "<id_1>",
                    events: [
                        { eventName: "diagnostic_message", timestampMs: "<timestamp>" }
                    ],
                    exceptions: [],
                    children: []
                }
            ]
        }
    },
    {
        name: "Test Case 4: Deep Multi-Level Nesting (Grandchild Linkages)",
        execute: () => {
            const root = createStreamingTelemetrySink("RootSpan", null, null, 50);
            const child = root.createSpan("ChildSpan");
            const grandchild = child.createSpan("GrandchildSpan");

            grandchild.addEvent("grandchild_op");
            grandchild.end();
            child.end();
            
            const rootTree = root.end();
            return rootTree;
        },
        expected: {
            rootName: "RootSpan",
            traceId: "<id_3>",
            spanId: null,
            parentSpanId: null,
            events: [],
            exceptions: [],
            children: [
                {
                    rootName: "ChildSpan",
                    traceId: "<id_3>",
                    spanId: "<id_1>",
                    parentSpanId: "<id_3>",
                    events: [],
                    exceptions: [],
                    children: [
                        {
                            rootName: "GrandchildSpan",
                            traceId: "<id_3>",
                            spanId: "<id_2>",
                            parentSpanId: "<id_1>",
                            events: [
                                { eventName: "grandchild_op", timestampMs: "<timestamp>" }
                            ],
                            exceptions: [],
                            children: []
                        }
                    ]
                }
            ]
        }
    },
    {
        name: "Test Case 5: Lazy Exception and Bad Primitives Handling",
        execute: () => {
            const root = createStreamingTelemetrySink("ExceptionSandbox", null, null, 50);
            
            root.addException(new Error("Operational failure"));
            root.addException(null);
            root.addException(undefined);
            root.addException("raw_error_message");

            return root.end();
        },
        expected: {
            rootName: "ExceptionSandbox",
            traceId: "<id_1>",
            spanId: null,
            parentSpanId: null,
            events: [],
            exceptions: [
                {
                    message: "Operational failure",
                    name: "Error",
                    stack: "<stack_trace>",
                    timestampMs: "<timestamp>"
                },
                {
                    message: "null",
                    name: "Error",
                    stack: "<stack_trace>",
                    timestampMs: "<timestamp>"
                },
                {
                    message: "undefined",
                    name: "Error",
                    stack: "<stack_trace>",
                    timestampMs: "<timestamp>"
                },
                {
                    message: "raw_error_message",
                    name: "Error",
                    stack: "<stack_trace>",
                    timestampMs: "<timestamp>"
                }
            ],
            children: []
        }
    },
    {
        name: "Test Case 6: Parent Preservation & Orphan Prevention under Zero-Watermark Stream Flushing",
        execute: () => {
            /** @type {any[]} */
            const flushes = [];
            const flushCallback = (traceId, spanId, events, exceptions, parentSpanId, rootName) => {
                flushes.push({ traceId, spanId, events, exceptions, parentSpanId, rootName });
            };

            const trace = createStreamingTelemetrySink("TraceEnvelope", null, flushCallback, 0);
            const rootSpan = trace.createSpan('rootSpan');
            rootSpan.addEvent('rootSpan_logged_something');
            
            const childSpan = rootSpan.createSpan('childSpan');
            rootSpan.addEvent('childSpan_logged_something');
            
            const childChildSpan = childSpan.createSpan('childChildSpan');
            // childChildSpan intentionally does not add any event
            
            const lastChildSpan = childChildSpan.createSpan('lastChildSpan');
            lastChildSpan.addEvent('will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned');

            const lastChildTree = lastChildSpan.end();
            const childChildTree = childChildSpan.end();
            const childTree = childSpan.end();
            const rootTree = rootSpan.end();
            const traceTree = trace.end();

            return {
                flushes,
                lastChildTree,
                childChildTree,
                childTree,
                rootTree,
                traceTree
            };
        },
        expected: {
            childChildTree: {
                children: [
                    {
                        children: [],
                        events: [
                            {
                                eventName: "will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned",
                                timestampMs: "<timestamp>"
                            }
                        ],
                        exceptions: [],
                        parentSpanId: "<id_1>",
                        rootName: "lastChildSpan",
                        spanId: "<id_2>",
                        traceId: "<id_3>"
                    }
                ],
                events: [],
                exceptions: [],
                parentSpanId: "<id_4>",
                rootName: "childChildSpan",
                spanId: "<id_1>",
                traceId: "<id_3>"
            },
            childTree: {
                children: [
                    {
                        children: [
                            {
                                children: [],
                                events: [
                                    {
                                        eventName: "will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned",
                                        timestampMs: "<timestamp>"
                                    }
                                ],
                                exceptions: [],
                                parentSpanId: "<id_1>",
                                rootName: "lastChildSpan",
                                spanId: "<id_2>",
                                traceId: "<id_3>"
                            }
                        ],
                        events: [],
                        exceptions: [],
                        parentSpanId: "<id_4>",
                        rootName: "childChildSpan",
                        spanId: "<id_1>",
                        traceId: "<id_3>"
                    }
                ],
                events: [],
                exceptions: [],
                parentSpanId: "<id_5>",
                rootName: "childSpan",
                spanId: "<id_4>",
                traceId: "<id_3>"
            },
            flushes: [
                {
                    events: [],
                    exceptions: [],
                    parentSpanId: null,
                    rootName: "TraceEnvelope",
                    spanId: "<id_3>",
                    traceId: "<id_3>"
                },
                {
                    events: [
                        {
                            eventName: "rootSpan_logged_something",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_3>",
                    rootName: "rootSpan",
                    spanId: "<id_5>",
                    traceId: "<id_3>"
                },
                {
                    events: [
                        {
                            eventName: "childSpan_logged_something",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_3>",
                    rootName: "rootSpan",
                    spanId: "<id_5>",
                    traceId: "<id_3>"
                },
                {
                    events: [],
                    exceptions: [],
                    parentSpanId: "<id_5>",
                    rootName: "childSpan",
                    spanId: "<id_4>",
                    traceId: "<id_3>"
                },
                {
                    events: [],
                    exceptions: [],
                    parentSpanId: "<id_4>",
                    rootName: "childChildSpan",
                    spanId: "<id_1>",
                    traceId: "<id_3>"
                },
                {
                    events: [
                        {
                            eventName: "will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_1>",
                    rootName: "lastChildSpan",
                    spanId: "<id_2>",
                    traceId: "<id_3>"
                }
            ],
            lastChildTree: {
                children: [],
                events: [
                    {
                        eventName: "will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned",
                        timestampMs: "<timestamp>"
                    }
                ],
                exceptions: [],
                parentSpanId: "<id_1>",
                rootName: "lastChildSpan",
                spanId: "<id_2>",
                traceId: "<id_3>"
            },
            rootTree: {
                children: [
                    {
                        children: [
                            {
                                children: [
                                    {
                                        children: [],
                                        events: [
                                            {
                                                eventName: "will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned",
                                                timestampMs: "<timestamp>"
                                            }
                                        ],
                                        exceptions: [],
                                        parentSpanId: "<id_1>",
                                        rootName: "lastChildSpan",
                                        spanId: "<id_2>",
                                        traceId: "<id_3>"
                                    }
                                ],
                                events: [],
                                exceptions: [],
                                parentSpanId: "<id_4>",
                                rootName: "childChildSpan",
                                spanId: "<id_1>",
                                traceId: "<id_3>"
                            }
                        ],
                        events: [],
                        exceptions: [],
                        parentSpanId: "<id_5>",
                        rootName: "childSpan",
                        spanId: "<id_4>",
                        traceId: "<id_3>"
                    }
                ],
                events: [
                    {
                        eventName: "rootSpan_logged_something",
                        timestampMs: "<timestamp>"
                    },
                    {
                        eventName: "childSpan_logged_something",
                        timestampMs: "<timestamp>"
                    }
                ],
                exceptions: [],
                parentSpanId: "<id_3>",
                rootName: "rootSpan",
                spanId: "<id_5>",
                traceId: "<id_3>"
            },
            traceTree: {
                children: [
                    {
                        children: [
                            {
                                children: [
                                    {
                                        children: [
                                            {
                                                children: [],
                                                events: [
                                                    {
                                                        eventName: "will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned",
                                                        timestampMs: "<timestamp>"
                                                    }
                                                ],
                                                exceptions: [],
                                                parentSpanId: "<id_1>",
                                                rootName: "lastChildSpan",
                                                spanId: "<id_2>",
                                                traceId: "<id_3>"
                                            }
                                        ],
                                        events: [],
                                        exceptions: [],
                                        parentSpanId: "<id_4>",
                                        rootName: "childChildSpan",
                                        spanId: "<id_1>",
                                        traceId: "<id_3>"
                                    }
                                ],
                                events: [],
                                exceptions: [],
                                parentSpanId: "<id_5>",
                                rootName: "childSpan",
                                spanId: "<id_4>",
                                traceId: "<id_3>"
                            }
                        ],
                        events: [
                            {
                                eventName: "rootSpan_logged_something",
                                timestampMs: "<timestamp>"
                            },
                            {
                                eventName: "childSpan_logged_something",
                                timestampMs: "<timestamp>"
                            }
                        ],
                        exceptions: [],
                        parentSpanId: "<id_3>",
                        rootName: "rootSpan",
                        spanId: "<id_5>",
                        traceId: "<id_3>"
                    }
                ],
                events: [],
                exceptions: [],
                parentSpanId: null,
                rootName: "TraceEnvelope",
                spanId: null,
                traceId: "<id_3>"
            }
        }
    },
    {
        name: "Test Case 7: Parent Preservation & Streaming Autonomy (Without Spans Ending)",
        execute: () => {
            /** @type {any[]} */
            const flushes = [];
            const flushCallback = (traceId, spanId, events, exceptions, parentSpanId, rootName) => {
                flushes.push({ traceId, spanId, events, exceptions, parentSpanId, rootName });
            };

            const trace = createStreamingTelemetrySink("TraceEnvelope", null, flushCallback, 0);
            const rootSpan = trace.createSpan('rootSpan');
            rootSpan.addEvent('rootSpan_logged_something');
            
            const childSpan = rootSpan.createSpan('childSpan');
            rootSpan.addEvent('childSpan_logged_something');
            
            const childChildSpan = childSpan.createSpan('childChildSpan');
            // childChildSpan intentionally does not add any event
            
            const lastChildSpan = childChildSpan.createSpan('lastChildSpan');
            lastChildSpan.addEvent('will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned');

            // Intentionally omit all end() lifecycles. 
            // We evaluate strictly what has streamed out in real-time.
            return {
                flushes
            };
        },
        expected: {
            flushes: [
                {
                    events: [],
                    exceptions: [],
                    parentSpanId: null,
                    rootName: "TraceEnvelope",
                    spanId: "<id_1>",
                    traceId: "<id_1>"
                },
                {
                    events: [
                        {
                            eventName: "rootSpan_logged_something",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_1>",
                    rootName: "rootSpan",
                    spanId: "<id_2>",
                    traceId: "<id_1>"
                },
                {
                    events: [
                        {
                            eventName: "childSpan_logged_something",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_1>",
                    rootName: "rootSpan",
                    spanId: "<id_2>",
                    traceId: "<id_1>"
                },
                {
                    events: [],
                    exceptions: [],
                    parentSpanId: "<id_2>",
                    rootName: "childSpan",
                    spanId: "<id_3>",
                    traceId: "<id_1>"
                },
                {
                    events: [],
                    exceptions: [],
                    parentSpanId: "<id_3>",
                    rootName: "childChildSpan",
                    spanId: "<id_4>",
                    traceId: "<id_1>"
                },
                {
                    events: [
                        {
                            eventName: "will_the_parent_of_this_lastChildSpan_gets_preserved_during_flush_and_avoid_causing_lastChildSpan_to_be_orphaned",
                            timestampMs: "<timestamp>"
                        }
                    ],
                    exceptions: [],
                    parentSpanId: "<id_4>",
                    rootName: "lastChildSpan",
                    spanId: "<id_5>",
                    traceId: "<id_1>"
                }
            ]
        }
    }
];

// ============================================================================
// RUN TESTS AND EMIT DETERMINISTIC OUTPUTS
// ============================================================================
let testsPassed = 0;
let testsFailed = 0;
let exitCode = 0;

for (const test of tests) {
    console.log(`Running: ${test.name}`);
    let rawResult;
    let sanitizedResult = null;
    let sanitizedExpected = null;
    let assertionError = null;

    try {
        rawResult = test.execute();
        sanitizedResult = sanitize(rawResult);
        sanitizedExpected = sanitize(test.expected);
        
        // Assert on symmetrically sanitized datasets to eliminate key-traversal-order discrepancies
        assertDeepEqual(sanitizedResult, sanitizedExpected);
        testsPassed++;
        logPass(test.name);
    } catch (err) {
        assertionError = err;
        testsFailed++;
        exitCode = 1;
        logFail(test.name, err);
    }

    console.log("[Expected Output]");
    console.log(JSON.stringify(sanitizedExpected, null, 2));

    console.log("\n[Actual Output]");
    console.log(JSON.stringify(sanitizedResult, null, 2));
    
    console.log("\n------------------------------------------------------------------\n");
}

console.log("==================================================================");
console.log(`Execution results: ${testsPassed} Passed, ${testsFailed} Failed`);
console.log("==================================================================");

process.exit(exitCode);