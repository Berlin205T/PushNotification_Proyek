/**
 * @file test-graphql.mjs
 * @description Self-contained, zero-dependency test suite to validate the multi-tenant
 * GraphQL News Adapter (createJawaposGraphQlDataSource) implementation in adapters.js.
 * 
 * It runs both full in-memory Mock Contract Validation (testing error boundaries, coercion,
 * fallbacks, and predicate mapping) and Live Endpoint Integration tests for all methods:
 * GetLatest(), GetArticleDetail(), SearchByKeyword(), and GetLatestByChannel().
 * 
 * Usage:
 *   node test-graphql.mjs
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
    console.log(`  ${COLOR.green}✔ PASS:${COLOR.reset} ${desc}`);
};

const logFail = (desc, err) => {
    console.log(`  ${COLOR.red}✘ FAIL:${COLOR.reset} ${desc}`);
    if (err) console.error(`    ${COLOR.red}Error:${COLOR.reset}`, err);
};

// ============================================================================
// TEMPORARY ESM SPECIFIER RESOLUTION RESOLVER
// ============================================================================
// Node's ES module system requires explicit extensions. Since adapters.js uses
// extensionless imports, we resolve them dynamically here by cloning the adapter
// to a temporary .mjs file, patching the imports, loading it, and cleaning it up.
// ============================================================================
const originalPath = path.resolve('src/systems/news/infra/adapters.js');
const tempPath = path.resolve('src/systems/news/infra/adapters_temp.mjs');

logHeader("Bootstrapping ES Modules Specifier Resolver");

let createJawaposGraphQlDataSource;
let NewsMapper;
let APIDispatcher;

try {
    let code = fs.readFileSync(originalPath, 'utf8');

    // Patch imports to contain standard .js/.mjs specifiers for native Node compatibility
    code = code.replace('from "../core/services"', 'from "../core/services.js"');
    code = code.replace('from "./mapper"', 'from "./mapper.js"');
    code = code.replace('from "./utils"', 'from "./utils.js"');

    fs.writeFileSync(tempPath, code, 'utf8');

    // Import mapped modules dynamically
    const adaptersModule = await import('../src/systems/news/infra/adapters_temp.mjs');
    const mapperModule = await import('../src/systems/news/infra/mapper.js');
    const utilsModule = await import('../src/systems/news/infra/utils.js');

    createJawaposGraphQlDataSource = adaptersModule.createJawaposGraphQlDataSource;
    NewsMapper = mapperModule.NewsMapper;
    APIDispatcher = utilsModule.APIDispatcher;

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
// MOCK DATA FACTORIES
// ============================================================================
const createMockGqlArticle = (id, articleId, title, slug) => ({
    id,
    article_id: articleId,
    title,
    slug,
    description: "Mock news description",
    cover: "https://manadopost.jawapos.com/images/mock.jpg",
    published_at: "2026-05-19T10:00:00.000Z",
    category: {
        id: "10",
        name: "Minahasa Raya",
        slug: "minahasa-raya"
    },
    authors: [
        {
            id: "5",
            name: "John Doe",
            avatar: "https://manadopost.jawapos.com/avatars/johndoe.jpg"
        }
    ]
});

// ============================================================================
// TEST SUITE: MEMORY CONTRACTS & LOGIC (ZERO NETWORK)
// ============================================================================
logHeader("Running Mock Unit Test Suite (In-Memory Contracts)");

let mockTestsPassed = 0;
let mockTestsFailed = 0;

const runMockTest = async (name, fn) => {
    try {
        await fn();
        logPass(name);
        mockTestsPassed++;
    } catch (err) {
        logFail(name, err);
        mockTestsFailed++;
    }
};

// --- Test 1: GetLatest Success Path ---
await runMockTest("GetLatest success path parses and normalizes articles", async () => {
    const mockArticles = [
        createMockGqlArticle("1", "art-101", "Breaking News 1", "breaking-news-1"),
        createMockGqlArticle("2", "art-102", "Breaking News 2", "breaking-news-2")
    ];

    const dispatcherMock = {
        PostRequest: async (payload, endpoint) => {
            // Verify payload variables
            if (payload.variables.first !== 15 || payload.variables.page !== 1) {
                throw new Error("Invalid variables passed to GetLatest articles query");
            }
            return {
                data: { // Axios response wrapper
                    data: { // GraphQL response wrapper
                        articles: {
                            data: mockArticles
                        }
                    }
                }
            };
        }
    };

    const dataSource = createJawaposGraphQlDataSource("2", {
        dispatcher: dispatcherMock,
        mapper: NewsMapper,
        config: { endpoint: "JAWAPOS_GRAPHQL" }
    });

    const result = await dataSource.GetLatest();

    // Assert structural integrity of return type
    if (result.source !== "jawapos") throw new Error("Incorrect source mapped");
    if (typeof result.fetchUnixtime !== "number") throw new Error("fetchUnixtime should be a number");

    // Verify jsonContent contents
    if (!Array.isArray(result.jsonContent)) throw new Error("jsonContent should be an array");
    if (result.jsonContent.length !== 2) throw new Error("Expected 2 articles in jsonContent");
    if (result.jsonContent[0].id !== "art-101") throw new Error("jsonContent missing/incorrect id");
    if (result.jsonContent[1].title !== "Breaking News 2") throw new Error("jsonContent missing/incorrect title");
    if (result.jsonContent[1].link !== "breaking-news-2") throw new Error("jsonContent missing/incorrect link");
});

// --- Test 2: GetArticleDetail Primary & Fallback paths ---
await runMockTest("GetArticleDetail executes fallback on slug when primary lookup is empty", async () => {
    const invocations = [];
    const dispatcherMock = {
        PostRequest: async (payload, endpoint) => {
            invocations.push(payload.variables);

            // Simulating: First lookup (by article_id) returns null
            if (payload.variables.filter.article_id === "custom-slug-id") {
                return {
                    data: {
                        data: {
                            article: null
                        }
                    }
                };
            }
            // Simulating: Second lookup (fallback by slug) returns data
            if (payload.variables.filter.slug === "custom-slug-id") {
                return {
                    data: {
                        data: {
                            article: createMockGqlArticle("9", "art-999", "Fallback Loaded Title", "custom-slug-id")
                        }
                    }
                };
            }
            return { data: { data: { article: null } } };
        }
    };

    const dataSource = createJawaposGraphQlDataSource("2", {
        dispatcher: dispatcherMock,
        mapper: NewsMapper,
        config: { endpoint: "JAWAPOS_GRAPHQL" }
    });

    const result = await dataSource.GetArticleDetail("custom-slug-id");

    // Assert dynamic routing & queries
    if (invocations.length !== 2) {
        throw new Error(`Expected exactly 2 query runs, got ${invocations.length}`);
    }
    if (invocations[0].filter.article_id !== "custom-slug-id") {
        throw new Error("First lookup did not query by article_id");
    }
    if (invocations[1].filter.slug !== "custom-slug-id") {
        throw new Error("Fallback did not query by slug");
    }

    // Assert payload resolved correctly from fallback strategy
    const articles = Array.isArray(result.jsonContent) ? result.jsonContent : (result.jsonContent ? [result.jsonContent] : []);
    if (!articles.some(art => art.title === "Fallback Loaded Title")) {
        throw new Error("Fallback loaded article details missing or incorrect in jsonContent");
    }
});

// --- Test 3: SearchByKeyword Scoping ---
await runMockTest("SearchByKeyword correctly wraps keyword and injects mandatory publisherId", async () => {
    let capturedVariables = null;
    const dispatcherMock = {
        PostRequest: async (payload, endpoint) => {
            capturedVariables = payload.variables;
            return {
                data: {
                    data: {
                        searchArticle: {
                            data: [createMockGqlArticle("3", "art-103", "Search Result", "search-result")]
                        }
                    }
                }
            };
        }
    };

    const dataSource = createJawaposGraphQlDataSource("mp-pub-77", {
        dispatcher: dispatcherMock,
        mapper: NewsMapper,
        config: { endpoint: "JAWAPOS_GRAPHQL" }
    });

    await dataSource.SearchByKeyword("merdeka");

    if (!capturedVariables) throw new Error("Dispatcher not executed");
    if (capturedVariables.filter.keyword !== "merdeka") throw new Error("Incorrect keyword passed");
    if (capturedVariables.filter.publisherId !== "mp-pub-77") throw new Error("Scoping failed to inject publisherId");
});

// --- Test 4: GetLatestByChannel Channel Mapping & Predicate Verification ---
await runMockTest("GetLatestByChannel translates channel slug and applies predicate slug verification", async () => {
    let capturedVariables = null;
    const dispatcherMock = {
        PostRequest: async (payload, endpoint) => {
            capturedVariables = payload.variables;
            return {
                data: {
                    data: {
                        categoryArticles: [
                            {
                                id: "1",
                                name: "Wrong Category Sibling",
                                slug: "national-incorrect",
                                articles: { data: [createMockGqlArticle("4", "art-104", "Drifted Data", "drifted")] }
                            },
                            {
                                id: "2",
                                name: "Minahasa Raya",
                                slug: "minahasa-raya",
                                articles: { data: [createMockGqlArticle("5", "art-105", "Valid Minahasa Article", "valid-minahasa")] }
                            }
                        ]
                    }
                }
            };
        }
    };

    const dataSource = createJawaposGraphQlDataSource("2", {
        dispatcher: dispatcherMock,
        mapper: NewsMapper,
        config: { endpoint: "JAWAPOS_GRAPHQL" }
    });

    // Test with minahasa_raya (which maps to category slug 'minahasa-raya')
    const result = await dataSource.GetLatestByChannel("minahasa_raya");

    if (capturedVariables.slug !== "minahasa-raya") {
        throw new Error(`Expected category slug 'minahasa-raya', got '${capturedVariables.slug}'`);
    }

    // Assert predicate slug verification successfully eliminated sibling category data drift
    const articles = Array.isArray(result.jsonContent) ? result.jsonContent : (result.jsonContent ? [result.jsonContent] : []);
    if (articles.some(art => art.title === "Drifted Data")) {
        throw new Error("Drifted data from sibling category incorrectly accepted!");
    }
    if (!articles.some(art => art.title === "Valid Minahasa Article")) {
        throw new Error("Correct category article from target slug was not selected");
    }
});

// --- Test 5: Standardized GQL Error Handling (Application/Logic level) ---
await runMockTest("GQL execution error returns empty fallback and logs error without throwing", async () => {
    let telemetryCaptured = null;
    const dispatcherMock = {
        PostRequest: async (payload, endpoint) => {
            return {
                data: {
                    errors: [
                        {
                            message: "Syntax Error: Field 'non_existent' is not defined on Article schema",
                            locations: [{ line: 3, column: 5 }]
                        }
                    ]
                }
            };
        }
    };

    const dataSource = createJawaposGraphQlDataSource("2", {
        dispatcher: dispatcherMock,
        mapper: NewsMapper,
        config: { endpoint: "JAWAPOS_GRAPHQL" },
        telemetryHandler: (p) => { telemetryCaptured = p; }
    });

    // Invoke. Should not crash because of our no-crash boundary policy
    const result = await dataSource.GetLatest();

    // Assert correct empty fallback mapped
    const articles = Array.isArray(result.jsonContent) ? result.jsonContent : (result.jsonContent ? [result.jsonContent] : []);
    if (articles.length > 0) {
        throw new Error("Expected empty articles in jsonContent due to logic failure");
    }

    // Verify error telemetry was registered correctly
    if (!telemetryCaptured) throw new Error("Telemetry was not called");
    if (telemetryCaptured.status !== "FAILURE") throw new Error("Telemetry status should be FAILURE");
    if (!telemetryCaptured.hasGraphQLErrors) throw new Error("Telemetry failed to register GraphQL error flag");
});

// --- Test 6: Network Failure Resilience ---
await runMockTest("Network transport failure returns empty fallback gracefully", async () => {
    const dispatcherMock = {
        PostRequest: async () => {
            throw new Error("DNS lookup timeout / Connection refused");
        }
    };

    const dataSource = createJawaposGraphQlDataSource("2", {
        dispatcher: dispatcherMock,
        mapper: NewsMapper,
        config: { endpoint: "JAWAPOS_GRAPHQL" }
    });

    const result = await dataSource.GetLatest();

    const articles = Array.isArray(result.jsonContent) ? result.jsonContent : (result.jsonContent ? [result.jsonContent] : []);
    if (articles.length > 0) {
        throw new Error("Expected empty fallback due to network timeout");
    }
});

// ============================================================================
// LIVE ENDPOINT INTEGRATION TESTS
// ============================================================================
logHeader("Running Live API Integration Tests");

let livePassed = 0;
let liveFailed = 0;

// Dynamic parameters extracted from live queries to ensure self-healing tests
let activeArticleId = "2605190045";
let activeSearchWord = "Kapolda";

const liveDataSource = createJawaposGraphQlDataSource("2", {
    dispatcher: APIDispatcher,
    mapper: NewsMapper,
    config: { endpoint: "JAWAPOS_GRAPHQL" }
});

const liveTests = [
    {
        name: "GetLatest Live Integration",
        fn: async () => {
            const result = await liveDataSource.GetLatest();
            if (!Array.isArray(result.jsonContent)) {
                throw new Error("Response jsonContent missing array wrapper");
            }
            if (result.jsonContent.length > 0) {
                // Dynamically extract a valid real article ID for testing GetArticleDetail
                const firstArticle = result.jsonContent[0];
                if (firstArticle && firstArticle.id) {
                    activeArticleId = firstArticle.id;
                    console.log(`    [Self-Healing] Captured active live article ID: ${activeArticleId}`);
                }

                // Dynamically extract a valid real word from the article title for testing SearchByKeyword
                if (firstArticle && firstArticle.title) {
                    const words = firstArticle.title.replace(/[^a-zA-Z\s]/g, '').split(/\s+/).filter(w => w.length > 5);
                    if (words.length > 0) {
                        activeSearchWord = words[0];
                        console.log(`    [Self-Healing] Captured active live search word: ${activeSearchWord}`);
                    }
                }
            } else {
                throw new Error("GetLatest returned empty channel items");
            }
            console.log(`    JSON Result Preview: ${JSON.stringify(result.jsonContent).slice(0, 180).trim()}...`);
        }
    },
    {
        name: "GetArticleDetail Live Integration",
        fn: async () => {
            console.log(`    Searching detail for active ID: ${activeArticleId}`);
            const result = await liveDataSource.GetArticleDetail(activeArticleId);
            const articles = Array.isArray(result.jsonContent) ? result.jsonContent : (result.jsonContent ? [result.jsonContent] : []);
            if (articles.length === 0) {
                throw new Error(`GetArticleDetail returned empty articles list for ID ${activeArticleId}`);
            }
            const found = articles.find(art => String(art.id) === String(activeArticleId) || String(art.link) === String(activeArticleId));
            if (!found) {
                throw new Error(`jsonContent missing expected id / link for ID ${activeArticleId}`);
            }
            console.log(`    JSON Result Preview: ${JSON.stringify(result.jsonContent).slice(0, 180).trim()}...`);
        }
    },
    {
        name: "SearchByKeyword Live Integration",
        fn: async () => {
            console.log(`    Running search for word: "${activeSearchWord}"`);
            const result = await liveDataSource.SearchByKeyword(activeSearchWord);
            if (!Array.isArray(result.jsonContent)) {
                throw new Error("Response jsonContent missing array wrapper");
            }
            console.log(`    JSON Result Preview: ${JSON.stringify(result.jsonContent).slice(0, 180).trim()}...`);
        }
    },
    {
        name: "GetLatestByChannel Live Integration",
        fn: async () => {
            const result = await liveDataSource.GetLatestByChannel("politik");
            if (!Array.isArray(result.jsonContent)) {
                throw new Error("Response jsonContent missing array wrapper");
            }
            console.log(`    JSON Result Preview: ${JSON.stringify(result.jsonContent).slice(0, 180).trim()}...`);
        }
    }
];

for (const test of liveTests) {
    try {
        console.log(`  Running: ${COLOR.yellow}${test.name}${COLOR.reset}...`);
        const startTime = Date.now();
        await test.fn();
        const latency = Date.now() - startTime;
        logPass(`${test.name} succeeded in ${COLOR.bright}${latency}ms${COLOR.reset}!`);
        livePassed++;
    } catch (err) {
        logFail(`${test.name} failed`, err);
        liveFailed++;
    }
}

// ============================================================================
// FINAL COMPREHENSIVE TEST REPORT
// ============================================================================
logHeader("Comprehensive News Adapter Test Report");

console.log(`${COLOR.bright}In-Memory Mock Contract Tests Summary:${COLOR.reset}`);
console.log(`  Tests Passed : ${COLOR.green}${mockTestsPassed}${COLOR.reset}`);
console.log(`  Tests Failed : ${COLOR.red}${mockTestsFailed}${COLOR.reset}`);

console.log(`\n${COLOR.bright}Live API Integration Tests Summary:${COLOR.reset}`);
console.log(`  Tests Passed : ${COLOR.green}${livePassed}${COLOR.reset}`);
console.log(`  Tests Failed : ${COLOR.red}${liveFailed}${COLOR.reset}`);

console.log(`\n${COLOR.bright}${COLOR.cyan}================================================================================${COLOR.reset}`);
if (mockTestsFailed === 0 && liveFailed === 0) {
    console.log(`${COLOR.bgGreen}${COLOR.bright} SUCCESS: All in-memory contract tests and live connection tests passed successfully! ${COLOR.reset}`);
    process.exit(0);
} else {
    console.log(`${COLOR.bgRed}${COLOR.bright} FAILURE: One or more tests failed. Please inspect logs. ${COLOR.reset}`);
    process.exit(1);
}
