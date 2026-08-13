// @ts-check

/**
 * @typedef {Object} TelemetryEvent
 * @property {number} timestampMs
 * @property {string} eventName
 * @property {*} [eventData]
 */

/**
 * @typedef {Object} TelemetryExceptionData
 * @property {number} timestampMs
 * @property {string} name
 * @property {string} message
 * @property {string} stack
 * @property {string} [errType]
 * @property {*} [errContent]
 * @property {TelemetryExceptionData|null} [rawError]
 */

/**
 * @typedef {Object} TelemetrySinkData
 * @property {string} rootName
 * @property {string} traceId
 * @property {string|null} spanId
 * @property {string|null} parentSpanId
 * @property {TelemetryEvent[]} events
 * @property {TelemetryExceptionData[]} exceptions
 */

/**
 * @callback OnSpanEndFn
 * @param {TelemetrySinkData} data
 * @returns {void}
 */

export { }