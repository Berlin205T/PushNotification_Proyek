// @ts-check

import { XMLParser } from 'fast-xml-parser'
import { NewsDomainService } from "../core/services"
import { NewsMapper } from "./mapper"
import { __DEVENV, APIConfig, APIDispatcher, genTelemetryId, LazyException, slugIdMap, StructuredError } from "./utils"

/** @typedef {import('../core/interfaces').IDataSource} IDataSource */
/** @typedef {import('../core/interfaces').INewsFetcherUseCase} INewsFetcherUseCase */
/** 
 * @typedef {{
 * title: string,
 * description: string,
 * link: string,
 * guid: {
 *     '#text': number,
 *     '@_isPermaLink': 'true' | 'false'
 * },
 * pubDate: string, // RFC 2822 format
 * 'dc:creator': string,
 * enclosure: { '@_url': string, '@_type': string, '@_length': string },
 * 'media:content': { 
 *  'media:title': string, 
 *  '@_url': string, 
 *  '@_type': string, 
 *  '@_medium': string 
 * },
 * 'content:encoded': string
 * }} ArticleParsedXml 
 */

/**
 * @typedef {Object} MpArticle
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} link
 * @property {number} pubDate published date in unix milliseconds
 * @property {string} creator
 * @property {string} thumbnailUrl
 * @property {string} url
 * @property {string} channel
 * @property {string} contentHtml
 */

/*
ADAPTERS

Define the concrete implementations of any inbound/driving ports and 
outbound/driven ports here
*/

/**
 * Creates a Telemetry Sink.
 * 
 * @param {string} rootName - The name of the tracing context
 * @param {import('../core/types').OnSpanEndFn} [onSpanEnd]
 * - callback that the span will trigger when you call .end(), if it's called
 * on a child span that has a parent, there would be an additional mechanism
 * behind the scenes to that the child span data coordinates with the parent span
 * before the child will call this callback.
 * @param {import('./utils').StreamFlushCallback} [flushStream]
 * - callback that telemetry will trigger and bring over the telemetry data
 * you can use this to send the telemetry data to any storage or analytics services
 * @param {number} [bufferWatermark=50] - Threshold of pending items before flushing
 * @param {import('./utils').InternalParentTelemetryData} [_internalParentTelemetryData]
 * 
 * @returns {import('../core/interfaces').ITelemetrySink}
 */
export const createStreamingTelemetrySink = (
    rootName,
    onSpanEnd,
    flushStream,
    bufferWatermark = 50,
    _internalParentTelemetryData,
) => {
    const generatedId = genTelemetryId();

    const isChild = !!_internalParentTelemetryData;
    const traceId = _internalParentTelemetryData?.traceId ?? generatedId;
    const spanId = isChild ? generatedId : null;
    const parentSpanId = _internalParentTelemetryData?.spanId || null;

    // Shared trace-lifetime tracking of registered span IDs
    const flushedSpans = _internalParentTelemetryData?.flushedSpans ?? new Set();

    // Trace-depth ancestry path to this node
    const ancestors = _internalParentTelemetryData?.ancestors ?? [];

    /** @type {import('../core/types').TelemetryEvent[]} */
    let _localEvents = [];

    /** @type {LazyException[]} */
    let _localExceptions = [];

    /** 
     * Container of completed child span datasets bubbled up on termination.
     * @type {import('../core/types').TelemetrySinkData[]} 
     */
    let _children = [];

    // Integer pointers tracking the boundaries of the flushed sliding window.
    let _flushedEventsCount = 0;
    let _flushedExceptionsCount = 0;

    /**
     * Lazily flushes missing ancestor metadata frames to prevent orphaned parent links
     * on the receiving backend.
     */
    function ensureAncestorsRegistered() {
        if (!flushStream) return;
        for (const ancestor of ancestors) {
            if (!flushedSpans.has(ancestor.spanId)) {
                flushStream(
                    traceId,
                    ancestor.spanId,
                    [], // Empty events register the span metadata
                    [], // Empty exceptions
                    ancestor.parentSpanId,
                    ancestor.name
                );
                flushedSpans.add(ancestor.spanId);
            }
        }
    }

    /**
     * Slices and serializes only the un-flushed segment of the local event logs.
     * Sets pointers to the current array length on success.
     */
    function evaluateWatermark() {
        if (!flushStream) return;

        const pendingEventsCount = _localEvents.length - _flushedEventsCount;
        const pendingExceptionsCount = _localExceptions.length - _flushedExceptionsCount;

        const hasPendingEvents = pendingEventsCount > 0 &&
            pendingEventsCount >= bufferWatermark;
        const hasPendingExceptions = pendingExceptionsCount > 0 &&
            pendingExceptionsCount >= bufferWatermark;

        if (hasPendingEvents || hasPendingExceptions) {
            ensureAncestorsRegistered();

            const unFlushedEvents = _localEvents.slice(_flushedEventsCount);
            const unFlushedExceptions = _localExceptions
                .slice(_flushedExceptionsCount)
                .map(exc => exc.toJSON());

            flushStream(
                traceId,
                spanId || traceId,
                unFlushedEvents,
                unFlushedExceptions,
                parentSpanId,
                rootName
            );

            _flushedEventsCount = _localEvents.length;
            _flushedExceptionsCount = _localExceptions.length;

            flushedSpans.add(spanId || traceId);
        }
    }

    /** @type {import('../core/interfaces').ITelemetrySink} */
    const impl = {
        createSpan(spanName, childOnSpanEndFn) {
            const parentData = {
                traceId,
                spanId: spanId || traceId,
                flushedSpans,
                ancestors: [
                    ...ancestors,
                    {
                        spanId: spanId || traceId,
                        parentSpanId: parentSpanId,
                        name: rootName
                    }
                ]
            };

            /**
             * Receives completed child datasets and appends them to the 
             * children array.
             * Crucially, child events are NOT mixed into _localEvents, 
             * completely preventing parent-level re-flushing and duplicate 
             * network traffic.
             * 
             * @param {import('../core/types').TelemetrySinkData} childSinkData
             */
            const modifiedSpanEndFn = childSinkData => {
                _children.push(childSinkData);
                evaluateWatermark();
                childOnSpanEndFn?.(childSinkData);
            };

            return createStreamingTelemetrySink(
                spanName,
                modifiedSpanEndFn,
                flushStream,
                bufferWatermark,
                parentData
            );
        },

        addEvent(name, data) {
            _localEvents.push({
                timestampMs: Date.now(),
                eventName: name,
                eventData: data
            });

            evaluateWatermark();
        },

        addException(err) {
            _localExceptions.push(new LazyException(err));
            evaluateWatermark();
        },

        end() {
            const pendingEventsCount =
                _localEvents.length - _flushedEventsCount;
            const pendingExceptionsCount =
                _localExceptions.length - _flushedExceptionsCount;

            const unFlushedEvents = _localEvents.slice(_flushedEventsCount);
            const unFlushedExceptions = _localExceptions
                .slice(_flushedExceptionsCount)
                .map(exc => exc.toJSON());

            if (
                flushStream &&
                (pendingEventsCount > 0 || pendingExceptionsCount > 0)
            ) {
                ensureAncestorsRegistered();

                flushStream(
                    traceId,
                    spanId || traceId,
                    unFlushedEvents,
                    unFlushedExceptions,
                    parentSpanId,
                    rootName
                );

                _flushedEventsCount = _localEvents.length;
                _flushedExceptionsCount = _localExceptions.length;

                flushedSpans.add(spanId || traceId);
            }

            const serializedExceptions = _localExceptions
                .map(exc => exc.toJSON());

            const collectedData = {
                rootName,
                traceId,
                spanId,
                parentSpanId,
                events: _localEvents,
                exceptions: serializedExceptions,
                children: _children
            };

            onSpanEnd?.(collectedData);

            _localEvents = [];
            _localExceptions = [];
            _children = [];

            return collectedData;
        }
    };

    return impl;
};

/**
 * @param {IDataSource} newsSource
 * @param {import('../core/interfaces').ITelemetrySink} [tele]
 * @returns {INewsFetcherUseCase}
 */
export const createNewsFetcherAppService = (newsSource, tele) => {
    const _telemetry = tele

    _telemetry?.addEvent('init', { method: 'createNewsFetcherAppService', newsSource })

    /** @type {INewsFetcherUseCase} */
    const controllerImpl = {
        GetLatest: async () => {
            const span = _telemetry?.createSpan('GetLatest')
            span?.addEvent('GetLatest', { newsSource })

            try {
                const news = await newsSource.GetLatest(span)
                const deduplicatedNews = NewsDomainService.deduplicateNews(
                    news,
                    newsItem => newsItem.id)

                //don't worry, the span?.end() in the finally block will still
                //be executed
                return deduplicatedNews
            } catch (error) {
                span?.addException(error)
                throw error
            } finally {
                span?.end()
            }
        },
        GetArticleDetail: async (articleId) => {
            const span = _telemetry?.createSpan('GetArticleDetail')
            span?.addEvent('GetArticleDetail', { articleId })

            try {
                const news = await newsSource.GetArticleDetail(articleId, span)

                //don't worry, the span?.end() in the finally block will still
                //be executed
                return news
            } catch (error) {
                span?.addException(error)
                throw error
            } finally {
                span?.end()
            }
        },
        SearchByKeyword: async (keyword) => {
            const span = _telemetry?.createSpan('SearchByKeyword')
            span?.addEvent('SearchByKeyword', { keyword })

            try {
                const news = await newsSource.SearchByKeyword(keyword, span)
                const deduplicatedNews = NewsDomainService.deduplicateNews(
                    news,
                    newsItem => newsItem.id)

                //don't worry, the span?.end() in the finally block will still
                //be executed
                return deduplicatedNews
            } catch (error) {
                span?.addException(error)
                throw error
            } finally {
                span?.end()
            }
        },
        GetLatestByChannel: async (channel) => {
            const span = _telemetry?.createSpan('GetLatestByChannel')
            span?.addEvent('GetLatestByChannel', { channel })

            try {
                const news = await newsSource.GetLatestByChannel(channel, span)
                const deduplicatedNews = NewsDomainService.deduplicateNews(
                    news,
                    newsItem => newsItem.id)

                //don't worry, the span?.end() in the finally block will still
                //be executed
                return deduplicatedNews
            } catch (error) {
                span?.addException(error)
                throw error
            } finally {
                span?.end()
            }

        }
    }

    return controllerImpl
}

/** @param {any} data */
const validateParsedArticleXml = data => {
    if (typeof data !== 'object')
        return null

    /** @type {string} */
    const title = data.title && typeof data.title === 'string' ?
        data.title : 'Tanpa Judul'
    /** @type {string} */
    const description = data.description && typeof data.description === 'string' ?
        data.description : 'Tanpa Deskripsi'
    /** @type {string} */
    const link = data.link && typeof data.link === 'string' ?
        data.link : ''
    /** @type {{'#text': number, '@_isPermaLink': 'true' | 'false'}} */
    const guid = data.guid && typeof data.guid === 'object' ?
        data.guid : { '#text': -1, '@_isPermaLink': 'false' }
    guid['#text'] = typeof guid['#text'] === 'number' ?
        guid['#text'] : -1
    guid['@_isPermaLink'] = typeof guid['@_isPermaLink'] === 'string' &&
        ['true', 'false'].includes(guid['@_isPermaLink']) ?
        guid['@_isPermaLink'] : 'false'
    /** @type {string} */
    const pubDate = data.pubDate && typeof data.pubDate === 'string' ?
        data.pubDate : ''
    /** @type {string} */
    const creator = data['dc:creator'] && typeof data['dc:creator'] === 'string' ?
        data['dc:creator'] : ''
    /** @type {{'@_url': string, '@_type': string, '@_length': string}} */
    const enclosure = data.enclosure && typeof data.enclosure === 'object' ?
        data.enclosure : { '@_url': '', '@_type': '', '@_length': '' }
    enclosure['@_url'] = typeof enclosure['@_url'] === 'string' ?
        enclosure['@_url'] : ''
    enclosure['@_type'] = typeof enclosure['@_type'] === 'string' ?
        enclosure['@_type'] : ''
    enclosure['@_length'] = typeof enclosure['@_length'] === 'string' ?
        enclosure['@_length'] : ''
    /** @type {{'@_url': string, '@_type': string, '@_medium': string}} */
    const mediaContent =
        data['media:content'] && typeof data['media:content'] === 'object' ?
            data['media:content'] :
            { '@_url': '', '@_type': '', '@_medium': '' }
    mediaContent['@_url'] = typeof mediaContent['@_url'] === 'string' ?
        mediaContent['@_url'] : ''
    mediaContent['@_type'] = typeof mediaContent['@_type'] === 'string' ?
        mediaContent['@_type'] : ''
    mediaContent['@_medium'] = typeof mediaContent['@_medium'] === 'string' ?
        mediaContent['@_medium'] : ''
    /** @type {string} */
    const contentEncoded =
        data['content:encoded'] && typeof data['content:encoded'] === 'string' ?
            data['content:encoded'] : ''

    return {
        title,
        description,
        link,
        guid,
        pubDate,
        'dc:creator': creator,
        enclosure,
        'media:content': mediaContent,
        'content:encoded': contentEncoded
    }
}

/**
 * @param {string} xml 
 * @param {XMLParser} parser
 */
const xmlToJson = (xml, parser) => {
    const parsed = parser.parse(xml)
    let articles = /** @type {ArticleParsedXml[]} */ ([])

    if (!parsed.rss?.channel?.item)
        return articles

    articles = !Array.isArray(parsed.rss.channel.item) ?
        [parsed.rss.channel.item] : parsed.rss.channel.item

    return articles.map(artc => validateParsedArticleXml(artc))
        .filter(artc => artc !== null)
}

/**
 * @param {() => number} getCurrentUnixMs
 * @returns {IDataSource}
 */
export const createJawaposRssDataSource = (getCurrentUnixMs = () => Date.now()) => {
    const parser = new XMLParser({ ignoreAttributes: false })
    /** @type {Map<string, {articleId: string, unixms: number}>} */

    //WARN/NOTE:
    //since rss data already came with the article's content, we create a local 
    //cache here that is independent from the cache wrapper, this is due to the 
    //GraphQl data source not already coming up with the content 
    //and i don't want to make cache wrapper being aware that "oh RSS has 
    //content, but graphql don't, better add an IF statement to accomodate the 
    //RSS", because that would violate the principle of encapsulation and 
    //abstraction.
    //
    //doing this in this local cache way instead is acceptable, because now 
    //JawaposRssDataSource can start serving article detail (if it's already in 
    //their cache) and throw DASOUR_UNSUPPORTED to be brutally honest to any 
    //upper layer/wrapper so that they (load balancer) could try using other 
    //data source instead. we don't declare that the article detail doesn't 
    //'exist' because it might exists on other data source
    //
    // - timo
    /** @type {Map<string, {articleId: string, article: MpArticle, unixms: number}>} */
    const memoryCache = new Map()
    //it is extremely rare for an article content 
    //to be changed after it's published
    const FOUR_HOURS_IN_MS = 1000 * 60 * 60 * 4

    if (__DEVENV) {
        const globalAny = /** @type {any} */ (globalThis)
        globalAny.manadopost = globalAny.manadopost || {}
        globalAny.manadopost.jawaposrss = globalAny.manadopost.jawaposrss || {}
        globalAny.manadopost.jawaposrss.memoryCache = memoryCache
    }

    /** @type {IDataSource} */
    const impl = {
        GetLatest: async (telemetry) => {
            const span = telemetry?.createSpan('JawaposRssDataSource.GetLatest')

            try {
                const response = await APIDispatcher.GetRequest('JAWAPOS_LATEST_RSS')

                const articles = xmlToJson(response.data, parser)
                    .map(article => /** @type {MpArticle} */({
                        id: article.guid['#text'].toString(),
                        title: article.title,
                        description: article.description,
                        link: article.link,
                        pubDate: new Date(article.pubDate).getTime(),
                        creator: article['dc:creator'],
                        thumbnailUrl: article.enclosure['@_url'],
                        url: article.link,
                        channel: 'latest',
                        contentHtml: article['content:encoded']
                    }))

                for (const article of articles) {
                    const inCache = memoryCache.has(article.id)
                    const lastCachedMs = inCache ?
                        (memoryCache.get(article.id)?.unixms || 0) : 0
                    const stale = inCache ?
                        (getCurrentUnixMs() - lastCachedMs > FOUR_HOURS_IN_MS) :
                        true

                    if (!inCache || stale)
                        memoryCache.set(
                            article.id, {
                            articleId: article.id,
                            article,
                            unixms: getCurrentUnixMs()
                        })

                }

                span?.addEvent('get_latest_from_manado_post_rss', {
                    articlesCount: articles.length
                })

                return NewsMapper.toDomain(
                    articles,
                    "manadoPostRss",
                    getCurrentUnixMs())
            } catch (err) {
                const error = new StructuredError('DASOUR_REQUEST_FAILED', {
                    message: 'Data source request failed',
                    source: 'JawaposRss',
                    endpoint: 'JAWAPOS_LATEST_RSS',
                }, err instanceof Error ? err : new Error(String(err)))
                // span?.addException(error)

                throw error
            } finally {
                span?.end()
            }
        },
        GetArticleDetail: async (articleId, telemetry) => {
            const span = telemetry?.createSpan('JawaposRssDataSource.GetArticleDetail')
            const cached = memoryCache.get(articleId)

            //--------------
            //clean up stale data from cache to pevent memory from balooning
            const keysToDelete = /** @type {string[]} */ ([])

            memoryCache.forEach((v, k) => {
                const stale = getCurrentUnixMs() - v.unixms > FOUR_HOURS_IN_MS

                if (stale)
                    keysToDelete.push(k)
            })

            span?.addEvent('stale_cache', {
                numOfStalesToDelete: keysToDelete.length
            })

            keysToDelete.forEach(v => memoryCache.delete(v))
            //--------------

            if (cached &&
                (getCurrentUnixMs() - cached.unixms <= FOUR_HOURS_IN_MS)) {

                span?.addEvent(
                    'get_article_detail_from_manado_post_rss', { articleId })

                span?.end()
                return NewsMapper.toDomain(
                    cached.article,
                    "manadoPostRss",
                    getCurrentUnixMs())
            }

            const err = new StructuredError('DASOUR_UNSUPPORTED', {
                message: 'Getting article detail is unsupported in this data source',
                source: 'JawaposRss',
                articleId
            })

            // span?.addEvent('get_article_detail_failed', { articleId, err })
            span?.end()
            throw err
        },
        SearchByKeyword: async (keyword, telemetry) => {
            const err = new StructuredError('DASOUR_UNSUPPORTED', {
                message: 'Searching article by keyword unsupported in this data source',
                source: 'manadoPostRss',
                keyword
            })

            throw err
        },
        GetLatestByChannel: async (channel, telemetry) => {
            const span = telemetry?.createSpan('JawaposRssDataSource.GetLatestByChannel')

            try {
                //WARN/NOTE: coerce string into typeof UrlKeys, need to make sure the string is valid
                const key = `JAWAPOS_${channel.replaceAll('-', '_').toUpperCase()}_RSS`

                if (!Object.keys(APIConfig.urls).includes(key)) {
                    const err = new StructuredError(
                        'DASOUR_UNSUPPORTED',
                        { message: `Unsupported Channel ${channel}`, parsed: key })
                    // telemetry?.addException(err)
                    span?.addEvent('get_latest_by_channel_failed', { channel, err })
                    throw err
                }

                const validKey = /** @type {import("./utils").UrlKeys} */ (key)

                const response = await APIDispatcher.GetRequest(validKey)

                const articles = xmlToJson(response.data, parser).map(article =>
                /** @type {MpArticle} */
                ({
                    id: article.guid['#text'].toString(),
                    title: article.title,
                    description: article.description,
                    link: article.link,
                    pubDate: new Date(article.pubDate).getTime(),
                    creator: article['dc:creator'],
                    thumbnailUrl: article.enclosure['@_url'],
                    url: article.link,
                    channel: channel,
                    contentHtml: article['content:encoded']
                }))

                for (const article of articles) {
                    const inCache = memoryCache.has(article.id)
                    const lastCachedMs = inCache ?
                        (memoryCache.get(article.id)?.unixms || 0) : 0
                    const stale = inCache ?
                        (getCurrentUnixMs() - lastCachedMs > FOUR_HOURS_IN_MS) :
                        true

                    if (!inCache || stale)
                        memoryCache.set(article.id, {
                            articleId: article.id,
                            article,
                            unixms: getCurrentUnixMs()
                        })

                }

                span?.addEvent('get_latest_from_manado_post_rss', {
                    articlesCount: articles.length
                })

                return NewsMapper.toDomain(
                    articles,
                    "manadoPostRss",
                    getCurrentUnixMs())
            } catch (err) {
                const error = new StructuredError('DASOUR_REQUEST_FAILED', {
                    message: 'Data source request failed',
                    source: 'JawaposRss',
                    channel: channel,
                }, err instanceof Error ? err : new Error(String(err)))
                // span?.addException(err)

                throw error
            } finally {
                span?.end()
            }
        }
    }

    return impl
}

//add MPDigitalDataSourceImpl if backend has been implemented

/** @param {number} ms */
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/**
 * @param {{sourceA: IDataSource, sourceB: IDataSource}} dataSources 
 * @param {{loadBalancingRatio: number}} [config]
 * @returns {IDataSource}
 */
export const createDataSourceLoadBalancerWrapper = (dataSources, config) => {
    const decideSourcesImportance = () => {
        const rand = Math.random()
        //fallback if config is undefined, 
        //this will cause them to always prefer source A
        const ratio = config ? config.loadBalancingRatio : 1.0

        return rand < ratio ?
            [dataSources.sourceA, dataSources.sourceB] :
            [dataSources.sourceB, dataSources.sourceA]
    }

    /**
     * @param {Array<(telemetry?: import('../core/interfaces').ITelemetrySink) => Promise<import("../core/entities").NewsEntity>>} sourceMethods
     * @param {string} methodName
     * @param {import('../core/interfaces').ITelemetrySink} [telemetry]
     */
    const doFetchWithRetries = async (sourceMethods, methodName, telemetry) => {
        /** @type {import("../core/entities").NewsEntity | null} */
        let result = null
        const sourcesErrors = /** @type {Array<any>} */ ([])

        for (const method of sourceMethods) {
            /** @type {import("../core/entities").NewsEntity | null} */
            let resp = null
            const errors = /** @type {Array<any>} */ ([])
            let retries = 3

            while (retries > 0) {
                try {
                    resp = await method(telemetry)

                    if (resp)
                        break
                } catch (err) {
                    errors.push(err)

                    if (err instanceof StructuredError &&
                        err.errType === 'DASOUR_UNSUPPORTED')
                        //breaker to skip doing backoff retry thing 
                        //because this source reports this feature 
                        //is not supported
                        break

                    //100ms, 200ms, 400ms
                    const backoffDelayMs = 100 * Math.pow(2, 3 - retries)
                    //add jitter up to 50ms
                    await sleep(backoffDelayMs + (Math.random() * 50))

                    retries--
                }
            }

            if (!resp) {
                telemetry?.addEvent('load_balancer_retry', {
                    message: 'unable to fetch data from one of the sources, retrying with the next one',
                    errors
                });
                sourcesErrors.push(errors)
                continue
            }

            result = resp
            break
        }

        if (!result) {
            const err = new StructuredError('RADISH_ALL_SOURCES_FAILED', {
                message: "All data sources failed to fetch data",
                method: methodName,
                sourcesErrors
            })
            // telemetry?.addException(err)
            throw err
        } else if (sourcesErrors.length > 0) {
            telemetry?.addEvent('load_balancer_warning', {
                message: 'data loaded successfully, but there are some errors',
                sourcesErrors
            })
        }

        return result
    }

    /** @type {IDataSource} */
    const impl = {
        GetLatest: async (telemetry) => {
            const span = telemetry?.createSpan('DataSourceLoadBalancer.GetLatest')

            try {
                return await doFetchWithRetries(
                    decideSourcesImportance()
                        .map(src => (tel) => src.GetLatest(tel)),
                    'GetLatest',
                    span)
            } catch (err) {
                //passthrough, we're only concerned about ending our span here
                //let the error be handled by our caller
                throw err
            } finally {
                span?.end()
            }
        },
        GetArticleDetail: async (articleId, telemetry) => {
            const span = telemetry?.createSpan('DataSourceLoadBalancer.GetArticleDetail')

            try {
                return await doFetchWithRetries(
                    decideSourcesImportance()
                        .map(src => (tel) => src.GetArticleDetail(articleId, tel)),
                    'GetArticleDetail',
                    span)
            } catch (err) {
                //passthrough, we're only concerned about ending our span here
                //let the error be handled by our caller
                throw err
            } finally {
                span?.end()
            }
        },
        SearchByKeyword: async (keyword, telemetry) => {
            const span = telemetry?.createSpan('DataSourceLoadBalancer.SearchByKeyword')

            try {
                return await doFetchWithRetries(
                    decideSourcesImportance()
                        .map(src => (tel) => src.SearchByKeyword(keyword, tel)),
                    'SearchByKeyword',
                    span)
            } catch (err) {
                //passthrough, we're only concerned about ending our span here
                //let the error be handled by our caller
                throw err
            } finally {
                span?.end()
            }
        },
        GetLatestByChannel: async (channel, telemetry) => {
            const span = telemetry?.createSpan('DataSourceLoadBalancer.GetLatestByChannel')

            try {
                return await doFetchWithRetries(
                    decideSourcesImportance()
                        .map(src => (tel) => src.GetLatestByChannel(channel, tel)),
                    'GetLatestByChannel',
                    span)
            } catch (err) {
                //passthrough, we're only concerned about ending our span here
                //let the error be handled by our caller
                throw err
            } finally {
                span?.end()
            }
        }
    }

    return impl
}

/**
 * @param {IDataSource} dataSource
 * @param {number} [staleThreshold]
 * @param {(key: string, value: any) => Promise<void>} saveToCache
 * @param {(key: string) => Promise<any | null>} loadFromCache
 * @param {(condition: (data: any) => boolean) => Promise<void>} deleteByCondition
 * @param {(key: string) => Promise<boolean>} has
 * @param {() => number} getCurrentUnixMs
 * @returns {IDataSource}
 */
export const createDataSourceCacheWrapper = (
    dataSource,
    staleThreshold,
    saveToCache = async (_, __) => { },
    loadFromCache = async _ => { return null },
    deleteByCondition = async _ => { },
    has = async (key) => false,
    getCurrentUnixMs = () => Date.now()
) => {
    const FIFTEEN_MINUTES_IN_MS = 15 * 60 * 1000
    let lastCacheCleaningUnixMs = 0
    // Use this function if we want to define a staled cache data
    // If the cached data is staled, then we update it back by 
    // re-fetching the data from the data source
    /**@param {number} fetchTime*/
    const isStale = fetchTime => {
        // Set to 15 min before the data is considered stale. update this later
        const staleDataThreshold = staleThreshold ? staleThreshold : 900_000

        // config ? config.loadBalancingRatio : 1.0
        const timeElapsed = getCurrentUnixMs() - fetchTime

        return timeElapsed > staleDataThreshold
    }

    /** @type {IDataSource} */
    const impl = {
        GetLatest: async (telemetry) => {
            const span = telemetry?.createSpan('DataSourceCacheWrapper.GetLatest')

            if (await has('latest_news')) {
                const { news, unixms } = await loadFromCache('latest_news')

                if (!isStale(unixms)) {
                    span?.addEvent('cache_hit', { method: 'GetLatest' })
                    span?.end()
                    return news
                }

                //otherwise it will fall-through below
            }

            try {
                span?.addEvent('cache_miss')
                const news = await dataSource.GetLatest(span)
                await saveToCache(
                    'latest_news',
                    { news, unixms: getCurrentUnixMs() })

                Array.isArray(news.jsonContent) && news.jsonContent.forEach(e => {
                    /** @type {MpArticle} */
                    const article = e

                    if (!article.contentHtml)
                        return;

                    const key = `article_${article.id}`
                    saveToCache(
                        key,
                        {
                            news: NewsMapper.toDomain(
                                article,
                                news.source,
                                getCurrentUnixMs()
                            ),
                            unixms: getCurrentUnixMs()
                        })
                })

                return news
            } catch (err) {
                //reuse cached news if available, even if stale
                if (await has('latest_news')) {
                    const { news } = await loadFromCache('latest_news')

                    span?.addEvent('cache_fallback_stale', {
                        message: 'Using stale cached news for GetLatest() due to fetch error',
                        error: err instanceof Error ? err.message : String(err)
                    })

                    span?.addException(err)

                    return news
                }

                span?.addException(err)
                throw err
            } finally {
                span?.end()
            }

        },
        GetArticleDetail: async (articleId, telemetry) => {
            const key = `article_${articleId}`
            const span = telemetry?.createSpan('DataSourceCacheWrapper.GetArticleDetail')

            if (await has(key)) {
                const { news, unixms } = await loadFromCache(key)

                //stagger cache cleaning to every 15 minutes instead of every
                //call to GetArticleDetail
                //
                //performance reason. but the tradeoff here is memory could 
                //build up during the stagger period, avoid waiting for too long
                //before cleaning
                if (getCurrentUnixMs() - lastCacheCleaningUnixMs > FIFTEEN_MINUTES_IN_MS) {
                    await deleteByCondition((data => isStale(data?.unixms)))
                    lastCacheCleaningUnixMs = getCurrentUnixMs()

                    // span?.addEvent('stale_cache_cleanup_triggered')
                }

                if (!isStale(unixms)) {
                    span?.addEvent('cache_hit', { method: 'GetArticleDetail', articleId, source: news.source })
                    span?.end()
                    return news
                }

                //otherwise it will fall-through below
            }

            try {
                const news = await dataSource.GetArticleDetail(articleId, span)

                await saveToCache(key, { news, unixms: getCurrentUnixMs() })

                return news
            } catch (err) {
                //reuse cached news if available, even if stale
                if (await has(key)) {
                    const { news } = await loadFromCache(key)
                    span?.addEvent('cache_fallback_stale', {
                        method: 'GetArticleDetail',
                        articleId,
                        message: 'Using stale cached news for GetArticleDetail() due to fetch error',
                        error: err instanceof Error ? err.message : String(err)
                    })
                    span?.addException(err)

                    return news
                }

                span?.addException(err)
                throw err
            } finally {
                span?.end()
            }
        },
        SearchByKeyword: async (keyword, telemetry) => {
            const news = await dataSource.SearchByKeyword(keyword, telemetry)

            return news
        },
        GetLatestByChannel: async (channel, telemetry) => {
            const key = `latest_by_channel_${channel}`
            const span = telemetry?.createSpan('DataSourceCacheWrapper.GetLatestByChannel')

            if (await has(key)) {
                const { news, unixms } = await loadFromCache(key)

                if (!isStale(unixms)) {
                    span?.addEvent('cache_hit', { channel })
                    span?.end()
                    return news
                }

                //otherwise it will fall-through below
            }

            try {
                span?.addEvent('cache_miss')
                const news = await dataSource.GetLatestByChannel(channel, span)
                await saveToCache(key, { news, unixms: getCurrentUnixMs() })

                Array.isArray(news.jsonContent) && news.jsonContent.forEach(e => {
                    /** @type {MpArticle} */
                    const article = e

                    if (!article.contentHtml)
                        return;

                    const key = `article_${article.id}`
                    saveToCache(
                        key,
                        {
                            news: NewsMapper.toDomain(
                                article,
                                news.source,
                                getCurrentUnixMs()
                            ),
                            unixms: getCurrentUnixMs()
                        })
                })

                return news
            } catch (err) {
                //reuse cached news if available, even if stale
                if (await has(key)) {
                    const { news } = await loadFromCache(key)
                    span?.addEvent('cache_fallback_stale', {
                        channel,
                        message: 'Using stale cached news for GetLatestByChannel() due to fetch error',
                        error: err instanceof Error ? err.message : String(err)
                    })
                    span?.addException(err)

                    return news
                }

                span?.addException(err)
                throw err
            } finally {
                span?.end()
            }
        }
    }

    return impl
}

/**
 * @typedef {Object} GqlCategory
 * @property {string} id
 * @property {string} name
 * @property {string} slug
 */

/**
 * @typedef {Object} GqlAuthor
 * @property {string} id
 * @property {string} name
 * @property {string} avatar
 */

/**
 * @typedef {Object} GqlArticle
 * @property {string} id
 * @property {string} article_id
 * @property {string} title
 * @property {string} slug
 * @property {string} description
 * @property {string} cover
 * @property {string} published_at
 * @property {string} [content]
 * @property {GqlCategory} [category]
 * @property {GqlAuthor[]} [authors]
 */

/**
 * @typedef {Object} GqlResponse
 * @property {Object} [data]
 * @property {any[]} [errors]
 */

/**
 * @typedef {Object} DataSourceDependencies
 * @property {typeof APIDispatcher} dispatcher
 * @property {typeof import('./mapper').NewsMapper} mapper
 * @property {Object} config
 * @property {keyof typeof APIConfig.urls} config.endpoint
 */

// Private constant fragment for standard article selection set
const ARTICLE_FRAGMENT = `
  fragment ArticleFields on Article {
    id
    article_id
    title
    slug
    description
    cover
    published_at
    category {
      id
      name
      slug
    }
    authors {
      id
      name
      avatar
    }
  }
`;

// Central Query Registry
const QUERIES = {
    LATEST_ARTICLES: `
        query GetLatestArticles($filter: ArticleFilter, $first: Int!, $page: Int) {
          articles(filter: $filter, first: $first, page: $page) {
            data {
              ...ArticleFields
            }
          }
        }
        ${ARTICLE_FRAGMENT}
    `,
    ARTICLE_DETAIL: `
        query GetArticleDetail($filter: ArticleFilter) {
          article(filter: $filter) {
            ...ArticleFields
            content
          }
        }
        ${ARTICLE_FRAGMENT}
    `,
    SEARCH_ARTICLES: `
        query SearchArticles($filter: SearchArticleFilter, $first: Int!, $page: Int) {
          searchArticle(filter: $filter, first: $first, page: $page) {
            data {
              ...ArticleFields
            }
          }
        }
        ${ARTICLE_FRAGMENT}
    `,
    CATEGORY_ARTICLES: `
        query CategoryArticles($slug: String!, $publisherId: ID) {
          categoryArticles(slug: $slug, publisherId: $publisherId) {
            id
            name
            slug
            articles {
              data {
                ...ArticleFields
              }
            }
          }
        }
        ${ARTICLE_FRAGMENT}
    `,
};

/**
 * Coerces and normalizes GQL DateTime scalar to standardized representation
 * @param {any} value
 * @returns {number} Coerced Unix timestamp (milliseconds)
 */
const _coerceDateTime = (value) => {
    if (!value)
        return 0;

    const parsed = Date.parse(value); //parse as unixms
    return isNaN(parsed) ? 0 : parsed;
};

/**
 * Adapts the channel from core to slug for gql
 * @param {import('../core/entities').Channels} channel 
 * @param {import('../core/interfaces').ITelemetrySink} [telemetry]
 */
const coreChannelToGqlSlug = (channel, telemetry) => {
    // Convert underscore to hyphen for slug compatibility
    const normalizedChannel = String(channel).replace(/_/g, '-');

    const exists = /** @type {{[key: string]: string}} */ (slugIdMap)[normalizedChannel]

    if (!exists) {
        telemetry?.addEvent('channel_warning', {
            message: `Channel '${channel}' does not exist, fallback to 'berita-utama'`,
            channel
        })

        return 'berita-utama'
    }

    return normalizedChannel
}

/**
 * Concrete JawaPos:ManadoPost GraphQL data source 
 * factory implementing IDataSource driven port
 * @param {DataSourceDependencies} dependencies - Injected helper tools
 * @returns {IDataSource}
 */
export const createJawaposGraphQlDataSource = (dependencies) => {
    const { dispatcher, mapper, config } = dependencies;
    const PUBLISHER_ID = 2;

    /**
     * Executes internal GQL queries with two-tier error handling, 
     * optional chaining, and telemetry hooks
     * @param {string} label 
     * - Operation label for tracing/telemetry (e.g. 'LATEST', 'DETAIL')
     * @param {string} query 
     * - Standard GraphQL query template literal
     * @param {Object} variables 
     * - GraphQL variable mapping
     * @param {import('../core/interfaces').ITelemetrySink} [telemetry]
     * @returns {Promise<GqlResponse>}
     */
    const _execute = async (label, query, variables, telemetry) => {
        const startTime = Date.now();
        let status = 'FAILURE', hasGqlErrors = false, responseJson = null;

        try {
            // telemetry?.addEvent('graphql_request', {
            //     label,
            //     message: `Invoking query for publisher: ${PUBLISHER_ID}`,
            //     publisherId: PUBLISHER_ID
            // });

            const response = await dispatcher.PostRequest(
                { query, variables },
                config.endpoint);

            responseJson = response.data;

            // GQL error validation (Tier 2: logic level)
            if (responseJson &&
                Array.isArray(responseJson.errors) &&
                responseJson.errors.length > 0) {

                hasGqlErrors = true;
                const topError = responseJson.errors[0];
                telemetry?.addEvent('graphql_error', {
                    label,
                    message: `GQL execution error: ${topError.message}`,
                    error: topError
                });

            } else {
                status = 'SUCCESS';
            }

            const endTime = Date.now();
            const latencyMs = endTime - startTime;

            telemetry?.addEvent('graphql_response', {
                label,
                latencyMs,
                status,
                hasGraphQLErrors: hasGqlErrors
            });

            return responseJson;
        } catch (error) {
            // Tier 1: network/transport error
            const endTime = Date.now();
            const latencyMs = endTime - startTime;

            telemetry?.addException(error);
            telemetry?.addEvent('graphql_response', {
                label,
                latencyMs,
                status,
                hasGraphQLErrors: hasGqlErrors
            });

            throw error
        }
    };

    /**
     * Coerces datetimes and maps to the same format we used on RSS
     * @param {GqlArticle | GqlArticle[] | null} articles
     * @returns {import("../core/entities").NewsEntity}
     */
    const transformAsMpArticleAndToDomain = (articles) => {
        const list = Array.isArray(articles) ?
            articles : (articles ? [articles] : []);

        const coerced = list.map(art => /** @type {MpArticle} */({
            id: art.article_id,
            title: art.title,
            description: art.description,
            link: art.slug,
            pubDate: _coerceDateTime(art.published_at),
            creator: art.authors?.map(author => author.name).join(", ") || "",
            thumbnailUrl: art.cover || '',
            url: `https://manadopost.jawapos.com/${art.slug}/${art.article_id}/article`,
            channel: art.category?.name || '',
            contentHtml: art.content,
        }));

        //return the actual news entity thingy if the list contains only single
        //element, this is to 
        return mapper.toDomain(coerced.length === 1 ? coerced[0] : coerced, "manadoPostGraphQl", Date.now());
    };

    /** @type {IDataSource} */
    const impl = {
        /**
         * Resolves the latest articles batch scoped to publisher
         * @param {import('../core/interfaces').ITelemetrySink} [telemetry]
         * @returns {Promise<import("../core/entities").NewsEntity>}
         */
        GetLatest: async (telemetry) => {
            const span = telemetry?.createSpan('JawaposGraphQlDataSource.GetLatest')

            try {
                const response = await _execute(
                    'LATEST',
                    QUERIES.LATEST_ARTICLES,
                    {
                        filter: { publisherId: PUBLISHER_ID },
                        first: 15,
                        page: 1
                    },
                    span
                );

                span?.addEvent('get_latest_from_manado_post_graph_ql', {
                    articlesCount: (/** @type {any} */(response?.data))?.
                        articles?.data.length
                })

                return transformAsMpArticleAndToDomain(
                    (/** @type {any} */(response?.data))?.articles?.data);
            } catch (error) {
                if (error instanceof StructuredError) {
                    const err = new StructuredError("GQL_REQUEST_FAILED", {
                        message: "Failed to fetch data",
                        source: "JawaposGraphQL",
                    }, error);
                    span?.addException(err)

                    throw err
                } else {
                    const err = new StructuredError(
                        'DASOUR_REQUEST_FAILED',
                        { message: 'Encountered an unknown error during fetching' },
                        new Error(String(error))
                    )
                    span?.addException(err)

                    throw err
                }
            } finally {
                span?.end()
            }
        },

        /**
         * Resolves a single article details with article_id lookup and 
         * optional slug identifier fallback
         * @param {string} articleId 
         * - Target legacy article identifier or slug URL
         * @param {import('../core/interfaces').ITelemetrySink} [telemetry]
         * @returns {Promise<import("../core/entities").NewsEntity>}
         */
        GetArticleDetail: async (articleId, telemetry) => {
            const span = telemetry?.createSpan('JawaposGraphQlDataSource.GetArticleDetail')

            try {
                // Primary strategy: Lookup using article_id
                let response = await _execute(
                    'DETAIL',
                    QUERIES.ARTICLE_DETAIL,
                    {
                        filter: {
                            publisherId: PUBLISHER_ID,
                            article_id: articleId
                        }
                    },
                    span
                );
                let rawArticle = (/** @type {any} */(response?.data))?.article;

                // Fallback: If not found, attempt slug secondary lookup
                if (!rawArticle) {
                    span?.addEvent('graphql_fallback', {
                        message: `Primary lookup returned null. Executing fallback query on slug...`,
                        articleId
                    })
                    response = await _execute(
                        'DETAIL_FALLBACK',
                        QUERIES.ARTICLE_DETAIL,
                        {
                            filter: {
                                publisherId: PUBLISHER_ID,
                                slug: articleId
                            }
                        },
                        span
                    );
                    rawArticle = (/** @type {any} */(response?.data))?.article;
                }

                if (!rawArticle) {
                    console.warn(`[GraphQL][GetArticleDetail] Article with identifier ${articleId} was not found.`);

                    const err = new StructuredError('GQL_DATA_NOT_FOUND', {
                        message: `Article with ID ${articleId} not found`,
                        articleId
                    })
                    span?.addException(err)
                    throw err
                }

                span?.addEvent(
                    'get_article_detail_from_manado_post_graph_ql',
                    { articleId })

                return transformAsMpArticleAndToDomain(rawArticle);
            } catch (error) {
                if (error instanceof StructuredError) {
                    const err = new StructuredError("GQL_REQUEST_FAILED", {
                        message: "Failed to fetch data",
                        source: "JawaposGraphQL",
                    }, error)

                    span?.addException(err)
                    throw err
                } else {
                    const err = new StructuredError(
                        'DASOUR_REQUEST_FAILED',
                        { message: 'Encountered an unknown error during fetching' },
                        new Error(String(error)))

                    span?.addException(err)
                    throw err
                }
            } finally {
                span?.end();
            }
        },

        /**
         * Queries articles matching query text using multi-tenant full-text 
         * search
         * @param {string} keyword - Full-text search term
         * @param {import('../core/interfaces').ITelemetrySink} [telemetry]
         * @returns {Promise<import("../core/entities").NewsEntity>}
         */
        SearchByKeyword: async (keyword, telemetry) => {
            const span = telemetry?.createSpan('JawaposGraphQlDataSource.SearchByKeyword')
            const safeKeyword = String(keyword);

            try {
                const response = await _execute(
                    'SEARCH',
                    QUERIES.SEARCH_ARTICLES,
                    {
                        filter: {
                            publisherId: PUBLISHER_ID,
                            keyword: safeKeyword
                        },
                        first: 50,
                        page: 1
                    },
                    span
                );

                span?.addEvent('search_article_from_manado_post_graph_ql', {
                    keyword,
                    articlesCount: (/** @type {any} */(response?.data))?.
                        searchArticle?.data.length
                });

                return transformAsMpArticleAndToDomain(
                    (/** @type {any} */(response?.data))?.searchArticle?.data);
            } catch (error) {
                if (error instanceof StructuredError) {
                    const err = new StructuredError("GQL_REQUEST_FAILED", {
                        message: "Failed to fetch data",
                        source: "JawaposGraphQL",
                    }, error)

                    span?.addException(err)
                    throw err

                } else {
                    const err = new StructuredError(
                        'DASOUR_REQUEST_FAILED',
                        { message: 'Encountered an unknown error during fetching' },
                        new Error(String(error)))

                    span?.addException(err)
                    throw err
                }
            } finally {
                span?.end()
            }
        },

        /**
         * Resolves the latest articles mapped by a domain channel category
         * @param {import("../core/entities").Channels} channel 
         * - Domain channel ID
         * @param {import('../core/interfaces').ITelemetrySink} [telemetry]
         * @returns {Promise<import("../core/entities").NewsEntity>}
         */
        GetLatestByChannel: async (channel, telemetry) => {
            const span = telemetry?.createSpan('JawaposGraphQlDataSource.GetLatestByChannel')

            try {
                if (channel.toLowerCase() === 'latest') {
                    throw new StructuredError(
                        'DASOUR_UNSUPPORTED',
                        { message: "Querying 'latest' isn't supported here, use GetLatest() instead", })
                }

                const slug = coreChannelToGqlSlug(channel, span)

                const response = await _execute(
                    'CHANNEL',
                    QUERIES.CATEGORY_ARTICLES,
                    { slug, publisherId: PUBLISHER_ID },
                    span);

                /** @type {any[]} */
                const categories =
                    (/** @type {any} */(response?.data))?.categoryArticles || [];
                const targetCategory = categories.find(c => c?.slug === slug);

                span?.addEvent('get_latest_from_manado_post_graph_ql', {
                    articlesCount: targetCategory?.articles?.data.length
                });

                return transformAsMpArticleAndToDomain(
                    targetCategory?.articles?.data || []);
            } catch (error) {
                if (error instanceof StructuredError) {
                    if (error.errType === 'DASOUR_UNSUPPORTED') {
                        span?.addEvent(
                            'get_latest_by_channel_unsupported_channel',
                            { channel, err: error })

                        throw error
                    }

                    const err = new StructuredError("GQL_REQUEST_FAILED", {
                        message: "Failed to fetch data",
                        source: "JawaposGraphQL",
                    }, error);

                    span?.addException(err)
                    throw err

                } else {
                    const err = new StructuredError(
                        'DASOUR_REQUEST_FAILED',
                        { message: 'Encountered an unknown error during fetching' },
                        new Error(String(error))
                    )

                    span?.addException(err)

                    throw err
                }
            } finally {
                span?.end()
            }
        }
    };

    return impl;
};
