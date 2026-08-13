/**
 * @file test-load-balancer.mjs
 * @description Self-contained, zero-dependency unit test suite to validate the
 * News Data Source Load Balancer Wrapper (createDataSourceLoadBalancerWrapper)
 * implementation in src/systems/news/infra/adapters.js.
 * 
 * It tests the business logic, failover recovery, transparent retries, error escalation,
 * and standard argument forwarding without using any external testing frameworks.
 * 
 * Usage:
 *   node __tests__/test-load-balancer.mjs
 */

import fs from 'fs';
import path from 'path';

// ============================================================================
// COLORFUL PREMIUM LOGGER HELPERS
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

const logDetail = (key, value) => {
    console.log(`    ${COLOR.yellow}→ ${key.padEnd(28)}:${COLOR.reset} ${value}`);
};

// ============================================================================
// DYNAMIC ES MODULE RESOLVER RESOLUTION
// ============================================================================
const originalPath = path.resolve('src/systems/news/infra/adapters.js');
const tempPath = path.resolve('src/systems/news/infra/adapters_temp.mjs');

logHeader("Bootstrapping ES Modules Specifier Resolver");

/** @type {Function} */
let createDataSourceLoadBalancerWrapper;
/** @type {typeof import('../src/systems/news/infra/utils').StructuredError} */
let StructuredError;

try {
    let code = fs.readFileSync(originalPath, 'utf8');

    // Patch imports to contain standard .js/.mjs specifiers for native Node compatibility
    code = code.replace('from "../core/services"', 'from "../core/services.js"');
    code = code.replace('from "./mapper"', 'from "./mapper.js"');
    code = code.replace('from "./utils"', 'from "./utils.js"');

    fs.writeFileSync(tempPath, code, 'utf8');

    // Import mapped modules dynamically relative to __tests__
    const adaptersModule = await import('../src/systems/news/infra/adapters_temp.mjs');
    const utilsModule = await import('../src/systems/news/infra/utils.js');

    createDataSourceLoadBalancerWrapper = adaptersModule.createDataSourceLoadBalancerWrapper;
    StructuredError = utilsModule.StructuredError;

    logPass("Compiled and dynamically loaded adapters.js with patched ESM specifiers!");
} catch (err) {
    logFail("Failed to load news adapters", err);
    process.exit(1);
} finally {
    // Delete temporary file to avoid dirtying the workspace
    if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
    }
}

// ============================================================================
// MOCK DATA SOURCE BUILDER & SEQUENCE HANDLER
// ============================================================================

/**
 * Mock implementation of the IDataSource port interface.
 * Tracks calls and arguments per method, allowing custom logic handlers.
 * 
 * @implements {import('../src/systems/news/core/interfaces').IDataSource}
 */
class MockDataSource {
    constructor() {
        /**
         * Tracks calls for each method: array of argument arrays.
         * @type {{
         *   GetLatest: any[][],
         *   GetArticleDetail: any[][],
         *   SearchByKeyword: any[][],
         *   GetLatestByChannel: any[][]
         * }}
         */
        this.calls = {
            GetLatest: [],
            GetArticleDetail: [],
            SearchByKeyword: [],
            GetLatestByChannel: []
        };

        /**
         * Configurable execution handlers for each method.
         * @type {{
         *   GetLatest: Function,
         *   GetArticleDetail: Function,
         *   SearchByKeyword: Function,
         *   GetLatestByChannel: Function
         * }}
         */
        this.handlers = {
            GetLatest: () => ({ source: 'mock', jsonContent: [] }),
            GetArticleDetail: (articleId) => ({ source: 'mock', jsonContent: [] }),
            SearchByKeyword: (keyword) => ({ source: 'mock', jsonContent: [] }),
            GetLatestByChannel: (channel) => ({ source: 'mock', jsonContent: [] })
        };
    }

    /**
     * @returns {Promise<any>}
     */
    async GetLatest() {
        this.calls.GetLatest.push([]);
        return this.handlers.GetLatest();
    }

    /**
     * @param {string} articleId
     * @returns {Promise<any>}
     */
    async GetArticleDetail(articleId) {
        this.calls.GetArticleDetail.push([articleId]);
        return this.handlers.GetArticleDetail(articleId);
    }

    /**
     * @param {string} keyword
     * @returns {Promise<any>}
     */
    async SearchByKeyword(keyword) {
        this.calls.SearchByKeyword.push([keyword]);
        return this.handlers.SearchByKeyword(keyword);
    }

    /**
     * @param {string} channel
     * @returns {Promise<any>}
     */
    async GetLatestByChannel(channel) {
        this.calls.GetLatestByChannel.push([channel]);
        return this.handlers.GetLatestByChannel(channel);
    }
}

/**
 * Creates a stateful stub handler that responds with a sequence of behaviors (values or errors).
 * @param {Array<any | Error>} sequence - Sequence of return values or Errors to throw.
 * @returns {Function}
 */
const createSequenceHandler = (sequence) => {
    let index = 0;
    return (...args) => {
        if (index >= sequence.length) {
            index = sequence.length - 1; // Repeat last element if sequence is exceeded
        }
        const item = sequence[index++];
        if (item instanceof Error) {
            throw item;
        }
        return item;
    };
};

/**
 * Recursively serializes any Error or StructuredError into a plain, fully serializable object.
 * Preserves the exact raw structure of nested errors.
 * 
 * @param {any} err - The error object to serialize.
 * @returns {any} A plain object representation of the error.
 */
const serializeError = (err) => {
    if (!err) return null;
    if (Array.isArray(err)) {
        return err.map(serializeError);
    }
    if (err instanceof StructuredError) {
        const serializedContent = { ...err.errContent };
        if (Array.isArray(serializedContent.errors)) {
            serializedContent.errors = serializedContent.errors.map(serializeError);
        }
        if (Array.isArray(serializedContent.sourcesErrors)) {
            serializedContent.sourcesErrors = serializedContent.sourcesErrors.map(serializeError);
        }
        return {
            errType: err.errType,
            errContent: serializedContent
        };
    }
    if (err instanceof Error) {
        return {
            name: err.name || err.constructor.name,
            message: err.message,
            stack: typeof err.stack === 'string' ? err.stack.split('\n')[0] : undefined
        };
    }
    return err;
};

// ============================================================================
// TEST RUNNER UTILITIES
// ============================================================================
logHeader("Running Load Balancer Mock Unit Tests");

let testsPassed = 0;
let testsFailed = 0;

/**
 * Runs a test case, catching errors and reporting success/failure.
 * @param {string} name - Description of the test case
 * @param {() => Promise<void>} fn - The test logic function
 */
const runTest = async (name, fn) => {
    try {
        console.log(`  ${COLOR.bright}Running: ${name}${COLOR.reset}`);
        await fn();
        logPass(name);
        testsPassed++;
    } catch (err) {
        logFail(name, err);
        testsFailed++;
    }
};

// ============================================================================
// UNIT TEST CASES
// ============================================================================

// --- Test 1: Always Route to Source A ---
await runTest("Always route to Source A when loadBalancingRatio is 1.0", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();
    
    const expectedResult = { source: 'sourceA', jsonContent: [{ id: 1 }] };
    sourceA.handlers.GetLatest = () => expectedResult;
    sourceB.handlers.GetLatest = () => { throw new Error("Should not be called"); };

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 1.0 }
    );

    logDetail("Load Balancing Ratio", "1.0");
    logDetail("Primary Preferred Source", "Source A");
    logDetail("Invoked Method", "GetLatest()");

    const result = await balancer.GetLatest();

    logDetail("Source A Call Count", sourceA.calls.GetLatest.length);
    logDetail("Source B Call Count", sourceB.calls.GetLatest.length);
    logDetail("Returned Result", JSON.stringify(result));

    if (result !== expectedResult) {
        throw new Error(`Expected result to be ${JSON.stringify(expectedResult)}, got ${JSON.stringify(result)}`);
    }
    if (sourceA.calls.GetLatest.length !== 1) {
        throw new Error(`Expected sourceA to be called exactly once, got ${sourceA.calls.GetLatest.length}`);
    }
    if (sourceB.calls.GetLatest.length !== 0) {
        throw new Error(`Expected sourceB not to be called, got ${sourceB.calls.GetLatest.length}`);
    }
});

// --- Test 2: Always Route to Source B ---
await runTest("Always route to Source B when loadBalancingRatio is 0.0", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();
    
    const expectedResult = { source: 'sourceB', jsonContent: [{ id: 2 }] };
    sourceA.handlers.GetLatest = () => { throw new Error("Should not be called"); };
    sourceB.handlers.GetLatest = () => expectedResult;

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 0.0 }
    );

    logDetail("Load Balancing Ratio", "0.0");
    logDetail("Primary Preferred Source", "Source B");
    logDetail("Invoked Method", "GetLatest()");

    const result = await balancer.GetLatest();

    logDetail("Source A Call Count", sourceA.calls.GetLatest.length);
    logDetail("Source B Call Count", sourceB.calls.GetLatest.length);
    logDetail("Returned Result", JSON.stringify(result));

    if (result !== expectedResult) {
        throw new Error(`Expected result to be ${JSON.stringify(expectedResult)}, got ${JSON.stringify(result)}`);
    }
    if (sourceB.calls.GetLatest.length !== 1) {
        throw new Error(`Expected sourceB to be called exactly once, got ${sourceB.calls.GetLatest.length}`);
    }
    if (sourceA.calls.GetLatest.length !== 0) {
        throw new Error(`Expected sourceA not to be called, got ${sourceA.calls.GetLatest.length}`);
    }
});

// --- Test 3: Fallback Default Ratio Preference ---
await runTest("Fallback to Source A preference when config is omitted", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();
    
    const expectedResult = { source: 'sourceA', jsonContent: [{ id: 3 }] };
    sourceA.handlers.GetLatest = () => expectedResult;
    sourceB.handlers.GetLatest = () => { throw new Error("Should not be called"); };

    const balancer = createDataSourceLoadBalancerWrapper({ sourceA, sourceB });

    logDetail("Load Balancing Ratio", "undefined (fallback default)");
    logDetail("Primary Preferred Source", "Source A (expected)");
    logDetail("Invoked Method", "GetLatest()");

    const result = await balancer.GetLatest();

    logDetail("Source A Call Count", sourceA.calls.GetLatest.length);
    logDetail("Source B Call Count", sourceB.calls.GetLatest.length);
    logDetail("Returned Result", JSON.stringify(result));

    if (result !== expectedResult) {
        throw new Error(`Expected result to be ${JSON.stringify(expectedResult)}, got ${JSON.stringify(result)}`);
    }
    if (sourceA.calls.GetLatest.length !== 1) {
        throw new Error(`Expected sourceA to be called exactly once, got ${sourceA.calls.GetLatest.length}`);
    }
    if (sourceB.calls.GetLatest.length !== 0) {
        throw new Error(`Expected sourceB not to be called, got ${sourceB.calls.GetLatest.length}`);
    }
});

// --- Test 4: Primary Source Failover to Secondary ---
await runTest("Failover to secondary source when primary source fails completely", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();
    
    // Source A fails all 3 retries
    sourceA.handlers.GetLatest = createSequenceHandler([
        new Error("A network error 1"),
        new Error("A network error 2"),
        new Error("A network error 3")
    ]);
    
    const expectedResult = { source: 'sourceB', jsonContent: [{ id: 4 }] };
    sourceB.handlers.GetLatest = () => expectedResult;

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 1.0 }
    );

    logDetail("Load Balancing Ratio", "1.0");
    logDetail("Primary Preferred Source", "Source A");
    logDetail("Invoked Method", "GetLatest()");
    logDetail("Source A Expected Failures", "3 consecutive network errors (exhausting retries)");

    const result = await balancer.GetLatest();

    logDetail("Source A Call Count", sourceA.calls.GetLatest.length);
    logDetail("Source B Call Count", sourceB.calls.GetLatest.length);
    logDetail("Returned Result", JSON.stringify(result));

    if (result !== expectedResult) {
        throw new Error(`Expected result to be ${JSON.stringify(expectedResult)}, got ${JSON.stringify(result)}`);
    }
    if (sourceA.calls.GetLatest.length !== 3) {
        throw new Error(`Expected sourceA to be retried 3 times before failing, got ${sourceA.calls.GetLatest.length}`);
    }
    if (sourceB.calls.GetLatest.length !== 1) {
        throw new Error(`Expected sourceB to be called once after sourceA failover, got ${sourceB.calls.GetLatest.length}`);
    }
});

// --- Test 5: All Sources Fail Escalates Error (Happy Structure Verification) ---
await runTest("Escalate StructuredError when all sources fail", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();
    
    // Both fail all retries with distinct errors
    sourceA.handlers.GetLatest = createSequenceHandler([
        new Error("A DNS Timeout"),
        new Error("A Connection Reset"),
        new Error("A Socket Closed")
    ]);
    sourceB.handlers.GetLatest = createSequenceHandler([
        new Error("B HTTP 500"),
        new Error("B HTTP 502"),
        new Error("B HTTP 503")
    ]);

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 1.0 }
    );

    logDetail("Load Balancing Ratio", "1.0");
    logDetail("Primary Preferred Source", "Source A");
    logDetail("Invoked Method", "GetLatest()");

    let caughtError = null;
    try {
        await balancer.GetLatest();
    } catch (err) {
        caughtError = err;
    }

    logDetail("Source A Call Count", sourceA.calls.GetLatest.length);
    logDetail("Source B Call Count", sourceB.calls.GetLatest.length);
    logDetail("Caught Error Name", caughtError ? caughtError.constructor.name : "None");
    logDetail("Structured Error Type", caughtError ? caughtError.errType : "N/A");
    logDetail("Structured Error Message", caughtError ? caughtError.message : "N/A");
    logDetail("Raw Structured Error JSON", "\n" + JSON.stringify(serializeError(caughtError), null, 2));

    if (!caughtError) {
        throw new Error("Expected balancer.GetLatest() to throw an error, but it succeeded.");
    }
    
    if (!(caughtError instanceof StructuredError)) {
        throw new Error(`Expected thrown error to be an instance of StructuredError, got ${caughtError.constructor.name}`);
    }

    if (caughtError.errType !== 'RADISH_ALL_SOURCES_FAILED') {
        throw new Error(`Expected errType to be 'RADISH_ALL_SOURCES_FAILED', got '${caughtError.errType}'`);
    }

    // Verify structural shape
    const content = caughtError.errContent;
    if (content.method !== 'GetLatest') {
        throw new Error(`Expected errContent.method to be 'GetLatest', got '${content.method}'`);
    }
    if (!Array.isArray(content.sourcesErrors) || content.sourcesErrors.length !== 2) {
        throw new Error(`Expected errContent.sourcesErrors to be array of length 2`);
    }

    const sourceAErrors = content.sourcesErrors[0];
    const sourceBErrors = content.sourcesErrors[1];

    if (!Array.isArray(sourceAErrors) || sourceAErrors.length === 0) {
        throw new Error(`Expected sourceA retry errors list to be a non-empty array`);
    }
    if (!Array.isArray(sourceBErrors) || sourceBErrors.length === 0) {
        throw new Error(`Expected sourceB retry errors list to be a non-empty array`);
    }

    if (sourceA.calls.GetLatest.length !== 3) {
        throw new Error(`Expected sourceA to be retried 3 times, got ${sourceA.calls.GetLatest.length}`);
    }
    if (sourceB.calls.GetLatest.length !== 3) {
        throw new Error(`Expected sourceB to be retried 3 times, got ${sourceB.calls.GetLatest.length}`);
    }
});

// --- Test 6: Transient Error Recovery via Retries ---
await runTest("Recover transparently from transient errors on primary source", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();
    
    const expectedResult = { source: 'sourceA', jsonContent: [{ id: 6 }] };
    // Source A fails 2 times, then succeeds on the 3rd attempt
    sourceA.handlers.GetLatest = createSequenceHandler([
        new Error("Transient error 1"),
        new Error("Transient error 2"),
        expectedResult
    ]);
    sourceB.handlers.GetLatest = () => { throw new Error("Should not be called"); };

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 1.0 }
    );

    logDetail("Load Balancing Ratio", "1.0");
    logDetail("Primary Preferred Source", "Source A");
    logDetail("Invoked Method", "GetLatest()");
    logDetail("Source A Expected Failures", "2 transient errors, then success on 3rd retry");

    const result = await balancer.GetLatest();

    logDetail("Source A Call Count", sourceA.calls.GetLatest.length);
    logDetail("Source B Call Count", sourceB.calls.GetLatest.length);
    logDetail("Returned Result", JSON.stringify(result));

    if (result !== expectedResult) {
        throw new Error(`Expected result to be ${JSON.stringify(expectedResult)}, got ${JSON.stringify(result)}`);
    }
    if (sourceA.calls.GetLatest.length !== 3) {
        throw new Error(`Expected sourceA to be called 3 times (2 failures + 1 success), got ${sourceA.calls.GetLatest.length}`);
    }
    if (sourceB.calls.GetLatest.length !== 0) {
        throw new Error(`Expected sourceB not to be called, got ${sourceB.calls.GetLatest.length}`);
    }
});

// --- Test 7: Correct Argument Propagation across other port methods ---
await runTest("Forward arguments correctly to underlying data source methods", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 1.0 }
    );

    logDetail("Load Balancing Ratio", "1.0");
    logDetail("Primary Preferred Source", "Source A");

    // GetArticleDetail
    sourceA.handlers.GetArticleDetail = (id) => ({ id, type: 'detail' });
    logDetail("Forward Target", "GetArticleDetail('article-123')");
    const detailResult = await balancer.GetArticleDetail('article-123');
    logDetail("Source A Received Arg", sourceA.calls.GetArticleDetail[0][0]);
    logDetail("Returned Result", JSON.stringify(detailResult));

    if (detailResult.id !== 'article-123') {
        throw new Error(`GetArticleDetail did not forward articleId correctly`);
    }
    if (sourceA.calls.GetArticleDetail[0][0] !== 'article-123') {
        throw new Error(`Expected sourceA.GetArticleDetail to receive 'article-123'`);
    }

    // SearchByKeyword
    sourceA.handlers.SearchByKeyword = (kw) => ({ kw, type: 'search' });
    logDetail("Forward Target", "SearchByKeyword('test-query')");
    const searchResult = await balancer.SearchByKeyword('test-query');
    logDetail("Source A Received Arg", sourceA.calls.SearchByKeyword[0][0]);
    logDetail("Returned Result", JSON.stringify(searchResult));

    if (searchResult.kw !== 'test-query') {
        throw new Error(`SearchByKeyword did not forward keyword correctly`);
    }
    if (sourceA.calls.SearchByKeyword[0][0] !== 'test-query') {
        throw new Error(`Expected sourceA.SearchByKeyword to receive 'test-query'`);
    }

    // GetLatestByChannel
    sourceA.handlers.GetLatestByChannel = (ch) => ({ ch, type: 'channel' });
    logDetail("Forward Target", "GetLatestByChannel('politik')");
    const channelResult = await balancer.GetLatestByChannel('politik');
    logDetail("Source A Received Arg", sourceA.calls.GetLatestByChannel[0][0]);
    logDetail("Returned Result", JSON.stringify(channelResult));

    if (channelResult.ch !== 'politik') {
        throw new Error(`GetLatestByChannel did not forward channel correctly`);
    }
    if (sourceA.calls.GetLatestByChannel[0][0] !== 'politik') {
        throw new Error(`Expected sourceA.GetLatestByChannel to receive 'politik'`);
    }
});

// --- Test 8: Structured Error Escalation across other Methods (Non-Happy Paths) ---
await runTest("Structured Error escalation contains correct method metadata across other endpoints", async () => {
    const sourceA = new MockDataSource();
    const sourceB = new MockDataSource();

    const errorSequence = [
        new Error("Connection Timeout 1"),
        new Error("Connection Timeout 2"),
        new Error("Connection Timeout 3")
    ];

    sourceA.handlers.GetArticleDetail = createSequenceHandler(errorSequence);
    sourceB.handlers.GetArticleDetail = createSequenceHandler(errorSequence);

    sourceA.handlers.SearchByKeyword = createSequenceHandler(errorSequence);
    sourceB.handlers.SearchByKeyword = createSequenceHandler(errorSequence);

    sourceA.handlers.GetLatestByChannel = createSequenceHandler(errorSequence);
    sourceB.handlers.GetLatestByChannel = createSequenceHandler(errorSequence);

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 1.0 }
    );

    // 1. GetArticleDetail Non-Happy Path
    let detailError = null;
    try {
        await balancer.GetArticleDetail('article-999');
    } catch (err) {
        detailError = err;
    }
    logDetail("Invoked Method", "GetArticleDetail('article-999')");
    logDetail("Caught Error Name", detailError ? detailError.constructor.name : "None");
    logDetail("Error Method Metadata", detailError ? detailError.errContent.method : "N/A");
    logDetail("Raw Error JSON", "\n" + JSON.stringify(serializeError(detailError), null, 2));

    if (!detailError || detailError.errContent.method !== 'GetArticleDetail') {
        throw new Error("Expected errContent.method to be 'GetArticleDetail'");
    }

    // 2. SearchByKeyword Non-Happy Path
    let searchError = null;
    try {
        await balancer.SearchByKeyword('corrupt-query');
    } catch (err) {
        searchError = err;
    }
    logDetail("Invoked Method", "SearchByKeyword('corrupt-query')");
    logDetail("Caught Error Name", searchError ? searchError.constructor.name : "None");
    logDetail("Error Method Metadata", searchError ? searchError.errContent.method : "N/A");
    logDetail("Raw Error JSON", "\n" + JSON.stringify(serializeError(searchError), null, 2));

    if (!searchError || searchError.errContent.method !== 'SearchByKeyword') {
        throw new Error("Expected errContent.method to be 'SearchByKeyword'");
    }

    // 3. GetLatestByChannel Non-Happy Path
    let channelError = null;
    try {
        await balancer.GetLatestByChannel('invalid-ch');
    } catch (err) {
        channelError = err;
    }
    logDetail("Invoked Method", "GetLatestByChannel('invalid-ch')");
    logDetail("Caught Error Name", channelError ? channelError.constructor.name : "None");
    logDetail("Error Method Metadata", channelError ? channelError.errContent.method : "N/A");
    logDetail("Raw Error JSON", "\n" + JSON.stringify(serializeError(channelError), null, 2));

    if (!channelError || channelError.errContent.method !== 'GetLatestByChannel') {
        throw new Error("Expected errContent.method to be 'GetLatestByChannel'");
    }
});

// --- Test 9: Resilience to API Contract Drift (Missing Port Method on preferred source) ---
await runTest("Resilience to missing port methods (API contract drift)", async () => {
    // sourceA is missing GetLatest method
    const sourceA = {}; 
    const sourceB = new MockDataSource();

    const expectedResult = { source: 'sourceB', jsonContent: [{ id: 9 }] };
    sourceB.handlers.GetLatest = () => expectedResult;

    const balancer = createDataSourceLoadBalancerWrapper(
        { sourceA, sourceB },
        { loadBalancingRatio: 1.0 } // Prefer source A
    );

    logDetail("Load Balancing Ratio", "1.0");
    logDetail("Source A Structure", "Empty object {} (missing GetLatest method)");
    logDetail("Source B Structure", "MockDataSource (functional)");
    logDetail("Invoked Method", "GetLatest()");

    const result = await balancer.GetLatest();

    logDetail("Source B Call Count", sourceB.calls.GetLatest.length);
    logDetail("Returned Result", JSON.stringify(result));

    if (result !== expectedResult) {
        throw new Error(`Expected result from Source B, got ${JSON.stringify(result)}`);
    }
    if (sourceB.calls.GetLatest.length !== 1) {
        throw new Error(`Expected sourceB to be called exactly once`);
    }
});

// ============================================================================
// FINAL COMPREHENSIVE TEST REPORT
// ============================================================================
logHeader("Load Balancer Test Report");

console.log(`${COLOR.bright}Load Balancer Unit Tests Summary:${COLOR.reset}`);
console.log(`  Tests Passed : ${COLOR.green}${testsPassed}${COLOR.reset}`);
console.log(`  Tests Failed : ${COLOR.red}${testsFailed}${COLOR.reset}`);

console.log(`\n${COLOR.bright}${COLOR.cyan}================================================================================${COLOR.reset}`);
if (testsFailed === 0) {
    console.log(`${COLOR.bgGreen}${COLOR.bright} SUCCESS: All load balancer tests passed successfully! ${COLOR.reset}`);
    process.exit(0);
} else {
    console.log(`${COLOR.bgRed}${COLOR.bright} FAILURE: One or more tests failed. Please inspect logs. ${COLOR.reset}`);
    process.exit(1);
}
