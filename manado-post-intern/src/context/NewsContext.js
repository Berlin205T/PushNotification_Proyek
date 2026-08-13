// @ts-check
import database from '@react-native-firebase/database'
import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import {
    createDataSourceCacheWrapper,
    createDataSourceLoadBalancerWrapper,
    createJawaposGraphQlDataSource,
    createJawaposRssDataSource,
    createNewsFetcherAppService,
    createStreamingTelemetrySink
} from '../systems/news/infra/adapters'
import { NewsMapper } from '../systems/news/infra/mapper'
import { __DEVENV, APIDispatcher, genTelemetryIdFromTimestamp } from '../systems/news/infra/utils'

/** @typedef {import('../systems/news/core/interfaces').INewsFetcherUseCase} INewsFetcherUseCase */
/** @typedef {import('../systems/news/core/interfaces').ITelemetrySink} ITelemetrySink */

/**
 * @typedef {Object} NewsFetcherServiceObject
 * @property {INewsFetcherUseCase["GetLatest"]} GetLatest
 * - gets the latest news
 * @property {INewsFetcherUseCase["GetArticleDetail"]} GetArticleDetail
 * - gets the news content
 * @property {INewsFetcherUseCase["SearchByKeyword"]} SearchByKeyword
 * - gets news that contains the keyword
 * @property {INewsFetcherUseCase["GetLatestByChannel"]} GetLatestByChannel
 * - gets the latest news from a specific channel
 */

/**
 * @typedef {Object} NewsContextPayload
 * @property {() => Promise<NewsFetcherServiceObject | null>} service
 */

/**
 * @param {() => boolean} condition 
 * @param {number} timeoutSec 
 * @returns {Promise<void>}
 */
const waitUntil = (condition, timeoutSec = 30) => {
    return new Promise((resolve, reject) => {
        const startTimeSec = Date.now() / 1000

        const interval = setInterval(() => {
            if (condition()) {
                clearInterval(interval)
                resolve()
            } else if (Date.now() / 1000 - startTimeSec >= timeoutSec)
                reject()
        }, 100)
    })
}

/** @type {React.Context<NewsContextPayload>} */
export const NewsContext = createContext(/** @type {any} */(null))

/**
 * NewsProvider manages the news system and its in-memory cache.
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children
 */
export const NewsProvider = ({ children }) => {
    /** 
     * In-memory cache using a ref to avoid re-renders.
     * Maps are used here as the storage mechanism for the cache wrapper.
     */
    const cacheRef = useRef(/** @type {Map<string, any> | null} */(null))
    const fetcherRef = useRef(/** @type {INewsFetcherUseCase | null} */(null))
    const telemetryRef = useRef(/** @type {ITelemetrySink | null} */(null))


    useEffect(() => {
        const asyncInit = async () => {
            try {
                if (!cacheRef.current)
                    cacheRef.current = new Map()

                /** @type {{loadBalancingRatio: number, staleDataThreshold: number} | null} */
                const newsModuleConfig = (await database().ref('/config/news').once('value')).val()

                //NOTE/WARN:
                //don't forget to comment these telemetry part when deploying to
                //production
                //
                //but uncomment these during development/debugging to enable
                //structured telemetry for diagnostic
                //
                //FOR AI AGENTS:
                //AVOID removing these if they're commented out, unless explicitly
                //asked to by the user

                // if (__DEVENV) {
                //     const globalAny = /** @type {any} */ (globalThis)
                //     globalAny.manadopost = globalAny.manadopost || {}
                //     globalAny.manadopost.telemetry = globalAny.manadopost.telemetry || {}

                //     // Initialize the traces mapping container
                //     const telemetry = globalAny.manadopost.telemetry
                //     telemetry.traces = telemetry.traces || {}

                //     // Attach the helper function if it doesn't exist yet
                //     if (typeof telemetry.getTree !== 'function') {
                //         telemetry.getTree = () => {
                //             /** @type {Record<string, any>} */
                //             const traces = telemetry.traces || {};

                //             /** @type {Record<string, any>} */
                //             const tree = {};

                //             /**
                //              * Resolves the earliest timestamp of a span.
                //              * @param {any} span
                //              * @returns {number}
                //              */
                //             const getSpanTimestamp = (span) => {
                //                 let minTime = Infinity;

                //                 // Check events
                //                 if (Array.isArray(span.events)) {
                //                     for (const e of span.events) {
                //                         if (e && typeof e.timestampMs === 'number' && e.timestampMs < minTime) {
                //                             minTime = e.timestampMs;
                //                         }
                //                     }
                //                 } else if (span.events && typeof span.events === 'object') {
                //                     for (const key of Object.keys(span.events)) {
                //                         const e = span.events[key];
                //                         if (e && typeof e.timestampMs === 'number' && e.timestampMs < minTime) {
                //                             minTime = e.timestampMs;
                //                         }
                //                     }
                //                 }

                //                 // Check exceptions if they exist
                //                 if (Array.isArray(span.exceptions)) {
                //                     for (const ex of span.exceptions) {
                //                         if (ex && typeof ex.timestampMs === 'number' && ex.timestampMs < minTime) {
                //                             minTime = ex.timestampMs;
                //                         }
                //                     }
                //                 }

                //                 return minTime === Infinity ? Date.now() : minTime;
                //             };

                //             Object.keys(traces).forEach(traceId => {
                //                 const traceNode = traces[traceId];
                //                 if (!traceNode || !traceNode.spans) return;

                //                 const rawSpans = traceNode.spans;

                //                 /** @type {Record<string, any>} */
                //                 const spansInTrace = {};

                //                 // 1. Deep-clone spans to prevent side-effects on raw logs
                //                 Object.keys(rawSpans).forEach(spanId => {
                //                     const rawSpan = rawSpans[spanId];
                //                     if (!rawSpan) return;

                //                     const hasEx = Array.isArray(rawSpan.exceptions) && rawSpan.exceptions.length > 0;

                //                     /** @type {any} */
                //                     const clonedSpan = {
                //                         spanId,
                //                         name: rawSpan.name || 'unnamed_span',
                //                         parentSpanId: rawSpan.parentSpanId || null,
                //                         events: Array.isArray(rawSpan.events) ? [...rawSpan.events] : [],
                //                         hasExceptions: hasEx
                //                     };

                //                     // Only attach exceptions array if it actually contains elements
                //                     if (hasEx) {
                //                         clonedSpan.exceptions = [...rawSpan.exceptions];
                //                     }

                //                     spansInTrace[spanId] = clonedSpan;
                //                 });

                //                 // 2. Count children for each span
                //                 /** @type {Record<string, number>} */
                //                 const childCount = {};
                //                 Object.keys(spansInTrace).forEach(spanId => {
                //                     childCount[spanId] = 0;
                //                 });

                //                 Object.keys(spansInTrace).forEach(spanId => {
                //                     const span = spansInTrace[spanId];
                //                     if (span.parentSpanId && spansInTrace[span.parentSpanId]) {
                //                         childCount[span.parentSpanId]++;
                //                     }
                //                 });

                //                 // 3. Initialize queue with leaf nodes
                //                 /** @type {string[]} */
                //                 const queue = [];
                //                 Object.keys(spansInTrace).forEach(spanId => {
                //                     if (childCount[spanId] === 0) {
                //                         queue.push(spanId);
                //                     }
                //                 });

                //                 /** @type {Set<string>} */
                //                 const processed = new Set();

                //                 // 4. Process bottom-up
                //                 while (queue.length > 0 || processed.size < Object.keys(spansInTrace).length) {
                //                     // Cyclic/orphan fallback: force-process remaining nodes with the lowest child counts
                //                     if (queue.length === 0) {
                //                         const remainingKeys = Object.keys(spansInTrace)
                //                             .filter(id => !processed.has(id))
                //                             .sort((a, b) => childCount[a] - childCount[b]);

                //                         if (remainingKeys.length === 0) break;
                //                         const forceId = remainingKeys[0];
                //                         childCount[forceId] = 0;
                //                         queue.push(forceId);
                //                     }

                //                     /** @type {any} */
                //                     const currentId = queue.shift();
                //                     if (!currentId || processed.has(currentId)) continue;
                //                     processed.add(currentId);

                //                     /** @type {any} */
                //                     const currentSpan = spansInTrace[currentId];

                //                     // Map and sort all items (raw events and child spans) chronologically
                //                     const sortedEventsList = currentSpan.events.map((/** @type {any} */ evt) => {
                //                         let timestamp = Date.now();
                //                         if (evt && typeof evt.timestampMs === 'number') {
                //                             timestamp = evt.timestampMs;
                //                         } else if (evt && evt.spanId) {
                //                             timestamp = getSpanTimestamp(evt);
                //                         }
                //                         return { timestamp, data: evt };
                //                     }).sort((/** @type {any} */ a, /** @type {any} */ b) => a.timestamp - b.timestamp);

                //                     // Convert to a dictionary with Base36 timestamp keys (avoiding collisions)
                //                     /** @type {Record<string, any>} */
                //                     const eventsDict = {};
                //                     sortedEventsList.forEach((/** @type {any} */ item) => {
                //                         let key;
                //                         if (item.data && typeof item.data.spanId === 'string') {
                //                             // Use the existing spanId key for child spans
                //                             key = item.data.spanId;

                //                             // Remove redundant fields to reduce clutter in the DevTools view
                //                             delete item.data.spanId;
                //                             delete item.data.parentSpanId;
                //                         } else {
                //                             // Use genTelemetryIdFromTimestamp to make regular events look like spanId keys
                //                             key = genTelemetryIdFromTimestamp(item.timestamp);
                //                         }

                //                         let uniqueKey = key;
                //                         let counter = 1;
                //                         while (eventsDict[uniqueKey] !== undefined) {
                //                             uniqueKey = `${key}_${counter}`;
                //                             counter++;
                //                         }
                //                         eventsDict[uniqueKey] = item.data;
                //                     });

                //                     currentSpan.events = eventsDict;

                //                     // 5. Mount or propagate upwards
                //                     if (currentSpan.parentSpanId && spansInTrace[currentSpan.parentSpanId]) {
                //                         const parentSpan = spansInTrace[currentSpan.parentSpanId];

                //                         // Set parent hasExceptions flag if child has exceptions
                //                         if (currentSpan.hasExceptions) {
                //                             parentSpan.hasExceptions = true;
                //                         }

                //                         // Place the completed child span into parent's events list
                //                         parentSpan.events.push(currentSpan);

                //                         childCount[currentSpan.parentSpanId]--;
                //                         if (childCount[currentSpan.parentSpanId] === 0) {
                //                             queue.push(currentSpan.parentSpanId);
                //                         }
                //                     } else {
                //                         // Root or orphaned span; add to final trace tree
                //                         tree[traceId] = tree[traceId] || { spans: {} };

                //                         // Remove redundant fields from root/orphaned spans before output
                //                         delete currentSpan.spanId;
                //                         delete currentSpan.parentSpanId;

                //                         tree[traceId].spans[currentId] = currentSpan;
                //                     }
                //                 }
                //             });

                //             return tree;
                //         };
                //     }
                // }

                // if (__DEVENV) {
                //     telemetryRef.current = createStreamingTelemetrySink(
                //         'NewsContext.asyncInit',
                //         data => {
                //             if (__DEVENV) console.log('[NewsContext][Telemetry]', JSON.stringify(data, null, 2))
                //         },
                //         (traceId, spanId, events, exceptions, parentSpanId, rootName) => {
                //             if (__DEVENV) {
                //                 const globalAny = /** @type {any} */ (globalThis)
                //                 globalAny.manadopost = globalAny.manadopost || {}
                //                 globalAny.manadopost.telemetry = globalAny.manadopost.telemetry || {}

                //                 const telemetry = globalAny.manadopost.telemetry
                //                 telemetry.traces = telemetry.traces || {}

                //                 telemetry.traces[traceId] = telemetry.traces[traceId] || { spans: {} }
                //                 const traceNode = telemetry.traces[traceId]

                //                 // Capture parentSpanId and name on the global flat span registration
                //                 traceNode.spans[spanId] = traceNode.spans[spanId] || {
                //                     parentSpanId: parentSpanId || null,
                //                     name: rootName || 'unnamed_span'
                //                 }
                //                 const spanNode = traceNode.spans[spanId]

                //                 // Ensure metadata is set if this is an incremental flush
                //                 if (parentSpanId && !spanNode.parentSpanId) {
                //                     spanNode.parentSpanId = parentSpanId
                //                 }
                //                 if (rootName && !spanNode.name) {
                //                     spanNode.name = rootName
                //                 }

                //                 if (Array.isArray(events) && events.length > 0) {
                //                     spanNode.events = spanNode.events || []
                //                     spanNode.events.push(...events)
                //                 }
                //                 if (Array.isArray(exceptions) && exceptions.length > 0) {
                //                     spanNode.exceptions = spanNode.exceptions || []
                //                     spanNode.exceptions.push(...exceptions)
                //                 }

                //                 //--------------
                //                 //if you're in development and starting to get crashes
                //                 //it's probably cuz the memory full of this telemetry traces
                //                 //
                //                 //uncomment these to limit the buildup of traces, but
                //                 //be careful though, you will lost debugging/diagnostic
                //                 //data
                //                 //
                //                 //NOTE: we delete by spans because in this module,
                //                 //trace_id is only generated once in the provider's
                //                 //init
                //                 //
                //                 // const spanKeys = Object.keys(traceNode.spans)
                //                 // const MAX_SPANS_PER_TRACE = 100

                //                 // if (spanKeys.length > MAX_SPANS_PER_TRACE) {
                //                 //     //sort lexicographically first, cuz spanId is
                //                 //     //sortable chronologically
                //                 //     spanKeys.sort()

                //                 //     //protect root span
                //                 //     const rootSpanIdx = spanKeys.indexOf(traceId)
                //                 //     if (rootSpanIdx !== -1)
                //                 //         spanKeys.splice(rootSpanIdx, 1)

                //                 //     //delete the oldest
                //                 //     const oldestSpanKey = spanKeys[0]

                //                 //     console.log(
                //                 //         `[Telemetry] Trace ${traceId} has too many spans (${spanKeys.length})`,
                //                 //         'dropping: ', traceNode.spans[oldestSpanKey]
                //                 //     )

                //                 //     if (oldestSpanKey)
                //                 //         delete traceNode.spans[oldestSpanKey]
                //                 // }
                //                 //--------------

                //             }
                //         },
                //         0
                //     )
                // }

                telemetryRef.current?.addEvent('config_loaded', { newsModuleConfig })

                //primary source
                const sourceA = createJawaposRssDataSource(() => Date.now())

                //secondary source
                const sourceB = createJawaposGraphQlDataSource({
                    config: { endpoint: 'JAWAPOS_GRAPHQL' },
                    // config: { endpoint: "INTENTIONALLY_WRONG" }, //for testing only
                    dispatcher: APIDispatcher,
                    mapper: NewsMapper,
                })

                //wrap with load balancer
                const loadBalancerWrapper = createDataSourceLoadBalancerWrapper(
                    { sourceA, sourceB }, newsModuleConfig ?? undefined)

                //then wrap load balancer with cache
                const cacheWrapper = createDataSourceCacheWrapper(
                    loadBalancerWrapper,
                    newsModuleConfig?.staleDataThreshold,
                    async (k, v) => void cacheRef.current?.set(k, v),
                    async k => cacheRef.current?.get(k) ?? null,
                    async cond => {
                        /** @type {string[]} */
                        const keysToDelete = []

                        cacheRef.current?.forEach((v, k) =>
                            cond(v) && keysToDelete.push(k))

                        keysToDelete.forEach(k => cacheRef.current?.delete(k))
                    },
                    async k => cacheRef.current?.has(k) || false
                )

                fetcherRef.current = createNewsFetcherAppService(cacheWrapper, telemetryRef.current ?? undefined)
            } catch (err) {
                if (__DEVENV) console.error('[NewsContext] asyncInit: failed to initialize news fetcher:', err)
            }
        }

        void asyncInit()

        return () => {
            telemetryRef.current?.end()
        }
    }, [])


    const value = useMemo(() =>
    /** @type {NewsContextPayload} */
    ({
        service: async () => {
            //breaker, fetcher already initialized, instantly return to avoid running the waitUntil
            if (fetcherRef.current !== null)
                return fetcherRef.current

            //fetcher is still initializing
            await waitUntil(() => fetcherRef.current !== null)

            //fetcher still null even after waiting till timeout
            if (fetcherRef.current === null) {
                if (__DEVENV) console.warn('[NewsContext] news fetcher service is null even after waiting till timeout, returning null')
                return null
            }

            return fetcherRef.current
        }
    }), [])

    return (
        <NewsContext.Provider value={value}>
            {children}
        </NewsContext.Provider>
    )
}

/**
 * Hook to access the news fetcher methods.
 * @returns {NewsContextPayload}
 */
export const useNews = () => {
    const context = useContext(NewsContext)

    if (!context)
        throw new Error('useNews must be used within a NewsProvider')

    return context
}
