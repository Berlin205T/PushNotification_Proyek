// @ts-check

/*
INTERFACES

Contains type definitions of ports, nothing more than that
*/

/** @typedef {import('./entities').NewsEntity} NewsEntity */

// [INBOUND PORTS] / [DRIVING PORTS] / [INTERFACES WHERE OUTSIDE WORLD INTERACTS WITH CORE]

/**
 * @typedef {Object} INewsFetcherUseCase
 * @property {(telemetry?: ITelemetrySink) => Promise<NewsEntity>} GetLatest
 * - gets the latest news
 * @property {(articleId: string, telemetry?: ITelemetrySink) => Promise<NewsEntity>} GetArticleDetail
 * - gets the news content
 * @property {(keyword: string, telemetry?: ITelemetrySink) => Promise<NewsEntity>} SearchByKeyword
 * - gets news that contains the keyword
 * @property {(channel: import('./entities').Channels, telemetry?: ITelemetrySink) => Promise<NewsEntity>} GetLatestByChannel
 * - gets the latest news from a specific channel
 */

// [OUTBOUND PORTS] / [DRIVEN PORTS] / [INTERFACES WHERE CORE INTERACTS WITH OUTSIDE WORLD]

/**
 * @typedef {Object} ITelemetrySink
 * @property {(spanName: string, childOnSpanEndFn?: import('./types').OnSpanEndFn) => ITelemetrySink} createSpan
 * @property {(eventName: string, eventData?: *) => void} addEvent
 * @property {(err: *) => void} addException
 * @property {() => import('./types').TelemetrySinkData} end
 */

/**
 * @typedef {Object} IDataSource
 * @property {(telemetry?: ITelemetrySink) => Promise<NewsEntity>} GetLatest 
 * - should serve the latest news
 * @property {(articleId: string, telemetry?: ITelemetrySink) => Promise<NewsEntity>} GetArticleDetail
 * - should serve the news content
 * @property {(keyword: string, telemetry?: ITelemetrySink) => Promise<NewsEntity>} SearchByKeyword
 * - should serve news that contains the keyword
 * @property {(channel: import('./entities').Channels, telemetry?: ITelemetrySink) => Promise<NewsEntity>} GetLatestByChannel 
 * - should serve the latest news from a specific channel
 */

export { }