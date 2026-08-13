// @ts-check

import axios, { AxiosError } from "axios"

export const __DEVENV = typeof __DEV__ !== 'undefined' ? __DEV__ : false

/**
 * @callback StreamFlushCallback
 * @param {string} traceId
 * @param {string} spanId
 * @param {import("../core/types").TelemetryEvent[]} events
 * @param {import("../core/types").TelemetryExceptionData[]} exceptions
 * @param {string|null} parentSpanId
 * @param {string|null} rootName
 * @returns {void}
 */

/**
 * @typedef {Object} InternalParentTelemetryData
 * @property {string} [traceId]
 * @property {string} [spanId]
 * @property {Set<string>} [flushedSpans]
 * @property {{spanId: string, parentSpanId: string|null, name: string}[]} [ancestors]
 */

export const ErrorTypes = /** @type {const} */ ({
    UNKNOWN_FAILURE: 'UNKNOWN_FAILURE',
    HTTP_SERVER_ERROR: 'HTTP_SERVER_ERROR',
    HTTP_NETWORK_ERROR: 'HTTP_NETWORK_ERROR',
    HTTP_UNKNOWN_ERROR: 'HTTP_UNKNOWN_ERROR',
    DASOUR_UNSUPPORTED: 'DASOUR_UNSUPPORTED',
    DASOUR_REQUEST_FAILED: 'DASOUR_REQUEST_FAILED',
    RADISH_ALL_SOURCES_FAILED: 'RADISH_ALL_SOURCES_FAILED',
    GQL_DATA_NOT_FOUND: 'GQL_DATA_NOT_FOUND',
    GQL_REQUEST_FAILED: 'GQL_REQUEST_FAILED'
})

export class StructuredError extends Error {
    /**
     * @param {typeof ErrorTypes[keyof typeof ErrorTypes]} errorType
     * @param {Object & {message: string, [key: string]: any}} errorContent
     * @param {Error | null} rawError
     */
    constructor(errorType, errorContent, rawError = null) {
        super(errorContent.message)

        this.errType = errorType
        this.errContent = errorContent
        this.rawError = StructuredError.normalize(rawError)
    }

    /** 
     * @param {Error | null} error 
     * @returns {StructuredError | null}
     */
    static normalize(error) {
        if (!error) return null

        if (error instanceof StructuredError) return error

        return new StructuredError('UNKNOWN_FAILURE', { message: error.message }, null)
            .withStack(error.stack || '')
    }

    /** @param {string} stack */
    withStack(stack) {
        this.stack = stack
        return this
    }
}

/**
* Wraps an error instance, storing metadata immediately but deferring stack trace 
* calculation. Safely releases internal references to avoid memory retention issues.
*/
export class LazyException {
    /**
     * @param {*} originalError
     */
    constructor(originalError) {
        this.timestampMs = Date.now();

        const actualError = originalError instanceof Error ? originalError : new Error(String(originalError));

        /** @type {string} */
        this.name = actualError.name || 'Error';
        /** @type {string} */
        this.message = actualError.message || '';

        /** @type {string | undefined} */
        this.errType = undefined;

        /** @type {* | undefined} */
        this.errContent = undefined;

        /** 
         * @private
         * @type {LazyException | null} 
         */
        this._lazyRawError = null;

        /** 
         * Retain reference to error strictly for resolving stack later
         * @private
         * @type {Error|null}
         */
        this._rawError = actualError;

        /**
         * @private
         * @type {string|undefined}
         */
        this._cachedStack = undefined;

        if (actualError instanceof StructuredError) {
            this.errType = actualError.errType;
            this.errContent = actualError.errContent;
            this._lazyRawError = actualError.rawError ? new LazyException(actualError.rawError) : null;
        }
    }

    /**
     * Resolves, caches, and formats the stack string on demand.
     * Immediately releases references to the raw error object to facilitate garbage collection.
     * @returns {string}
     */
    get stack() {
        if (this._cachedStack === undefined) {
            if (this._rawError) {
                this._cachedStack = this._rawError.stack || '';
                this._rawError = null; // Sever the reference to allow GC of scope/closure trees
            } else {
                this._cachedStack = '';
            }
        }
        return this._cachedStack;
    }

    /**
     * Standard JSON serialization hook. Resolves stack traces on demand.
     * @returns {import("../core/types").TelemetryExceptionData}
     */
    toJSON() {
        /** @type {import("../core/types").TelemetryExceptionData} */
        const json = {
            timestampMs: this.timestampMs,
            name: this.name,
            message: this.message,
            stack: this.stack
        };

        if (this.errType !== undefined) {
            json.errType = this.errType;
        }
        if (this.errContent !== undefined) {
            json.errContent = this.errContent;
        }
        if (this._lazyRawError) {
            json.rawError = this._lazyRawError.toJSON();
        }

        return json;
    }
}

const BASE36_MAX_THREE_RANDOM_CHARS = 46656

/**
 * Generates a lightweight, fixed-width, lexicographically sortable Telemetry ID.
 * * DESIGN JUSTIFICATION (React Native Local-First Context):
 * 1. Performance API Avoidance: Out-of-the-box W3C performance globals (like timeOrigin) 
 * are incomplete or unstable across Hermes/JSC runtimes, risking NaN strings or crashes. 
 * This uses standard Date.now() for universal cross-platform safety.
 * 2. Lexicographical Sorting: Fixed-width padding (16-char time, 4-char random) guarantees 
 * that strings sort in exact chronological order alphabetically, avoiding backend 
 * indexing/hotspotting issues common with variable-length base-36 strings.
 * 3. Stateless & Bridge-Safe: Eliminating mutable global counters prevents ID state 
 * wipes during React Native Fast Refresh / bundle reloads. Zero native-module crypto 
 * dependencies means it runs synchronously without blocking UI rendering frames.
 * * TRADEOFFS:
 * - Distributed Collision Risk: Designed for single-client local telemetry chronological tracking. 
 * It minimizes same-millisecond collisions (via a 1-in-46,656 random multiplier) but does 
 * not eliminate them globally. Do not use as a primary cluster-wide database PK.
 * * @returns {string} Fixed 21-character alphanumeric sortable ID
 */
export function genTelemetryId() {
    const timePart = Date.now()
        .toString(36)
        .padStart(16, '0')
    const randomPart = Math.floor(Math.random() * BASE36_MAX_THREE_RANDOM_CHARS)
        .toString(36)
        .padStart(4, '0')

    return `${timePart}${randomPart}`
}

/**
 * Generates a lightweight, fixed-width, lexicographically sortable Telemetry ID from a timestamp.
 * * @param {number} timestampMs - Unix timestamp in milliseconds
 * @returns {string} Fixed 21-character alphanumeric sortable ID
 */
export function genTelemetryIdFromTimestamp(timestampMs) {
    const timePart = timestampMs
        .toString(36)
        .padStart(16, '0')
    const randomPart = Math.floor(Math.random() * BASE36_MAX_THREE_RANDOM_CHARS)
        .toString(36)
        .padStart(4, '0')

    return `${timePart}${randomPart}`
}

export const APIConfig = {
    urls: {
        JAWAPOS_LATEST_RSS: "https://manadopost.jawapos.com/rss/berita-utama?feed=msn",
        JAWAPOS_EKBIS_RSS: "https://manadopost.jawapos.com/rss/ekbis?feed=msn",
        JAWAPOS_KAPOL_RSS: "https://manadopost.jawapos.com/rss/kapol?feed=msn",
        JAWAPOS_TEROPONG_RSS: "https://manadopost.jawapos.com/rss/teropong?feed=msn",
        JAWAPOS_MINAHASA_RAYA_RSS: "https://manadopost.jawapos.com/rss/minahasa-raya?feed=msn",
        JAWAPOS_NUSA_UTARA_RSS: "https://manadopost.jawapos.com/rss/nusa-utara?feed=msn",
        JAWAPOS_BOLMONG_RAYA_RSS: "https://manadopost.jawapos.com/rss/bolmong-raya?feed=msn",
        JAWAPOS_NASIONAL_RSS: "https://manadopost.jawapos.com/rss/nasional?feed=msn",
        JAWAPOS_PUBLIKA_RSS: "https://manadopost.jawapos.com/rss/publika?feed=msn",
        JAWAPOS_POLITIK_RSS: "https://manadopost.jawapos.com/rss/politik?feed=msn",
        JAWAPOS_ESPORT_RSS: "https://manadopost.jawapos.com/rss/esport?feed=msn",
        JAWAPOS_HEALTHY_RSS: "https://manadopost.jawapos.com/rss/healthy?feed=msn",
        JAWAPOS_HUKUM_RSS: "https://manadopost.jawapos.com/rss/hukum?feed=msn",
        JAWAPOS_INTERNASIONAL_RSS: "https://manadopost.jawapos.com/rss/internasional?feed=msn",
        JAWAPOS_LIFESTYLETEKNOLOGI_RSS: "https://manadopost.jawapos.com/rss/lifestyleteknologi?feed=msn",
        JAWAPOS_LIPUTAN_KHUSUS_RSS: "https://manadopost.jawapos.com/rss/liputan-khusus?feed=msn",
        JAWAPOS_OLAHRAGA_RSS: "https://manadopost.jawapos.com/rss/olahraga?feed=msn",
        JAWAPOS_OPINI_RSS: "https://manadopost.jawapos.com/rss/opini?feed=msn",
        JAWAPOS_OTOMOTIF_RSS: "https://manadopost.jawapos.com/rss/otomotif?feed=msn",
        JAWAPOS_SHOW_CELEBRITIES_RSS: "https://manadopost.jawapos.com/rss/show-celebrities?feed=msn",
        JAWAPOS_XPRESI_RSS: "https://manadopost.jawapos.com/rss/xpresi?feed=msn",
        JAWAPOS_GRAPHQL: "https://api-jjmn.jawapos.com/api-jp-graphql/",
    },
    requestOptions: /** @type {import("axios").AxiosRequestConfig} */({
        headers: {
            'Content-Type': 'application/json',
            //intentional, don't ask, don't comment, ignore
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        timeout: 15 * 1000 //in ms
    })
}

/** @typedef {keyof typeof APIConfig.urls} UrlKeys */

export const APIDispatcher = {
    /**
     * @param {UrlKeys} endpoint
     */
    GetRequest: async (endpoint) => {
        const url = APIConfig.urls[endpoint] ?? 'BUG_BUG_BUG_INVALID_URL'

        try {
            const response = await axios.get(url, APIConfig.requestOptions);

            return response
        } catch (error) {
            if (axios.isAxiosError(error)) {
                //request was sent successfully but server returns error
                if (error.response) {
                    throw new StructuredError('HTTP_SERVER_ERROR', {
                        message: 'HTTP Server Error',
                        endpoint: url,
                        response: error.response
                    }, error)
                }
                //request was made but no response was received (Network / Unreachable Server)
                else if (error.request) {
                    throw new StructuredError('HTTP_NETWORK_ERROR', {
                        message: 'Network error',
                        endpoint: url,
                    }, error)
                }
                //something happened when setting up the request
                else {
                    throw new StructuredError('HTTP_UNKNOWN_ERROR', {
                        message: 'Unknown error',
                        endpoint: url,
                    }, error)
                }
            } else {
                //Something else happened that triggered an error
                throw new StructuredError('UNKNOWN_FAILURE', {
                    message: 'Unknown error',
                    endpoint: url,
                }, !(error instanceof Error) ? new Error(JSON.stringify(error)) : error)
            }
        }
    },

    /**
     * @param {{[key: string]: any}} payload
     * @param {keyof typeof APIConfig.urls} endpoint
     */
    PostRequest: async (payload, endpoint) => {
        const url = APIConfig.urls[endpoint] ?? 'BUG_BUG_BUG_INVALID_URL'

        try {
            const response = await axios.post(url, payload, APIConfig.requestOptions);

            return response
        } catch (error) {
            if (axios.isAxiosError(error)) {
                //request was sent successfully but server returns error
                if (error.response) {
                    throw new StructuredError('HTTP_SERVER_ERROR', {
                        message: 'HTTP Server Error',
                        endpoint: url,
                        payload,
                        response: error.response,
                    }, error)
                }
                //request was made but no response was received (Network / Unreachable Server)
                else if (error.request) {
                    throw new StructuredError('HTTP_NETWORK_ERROR', {
                        message: 'Network error',
                        endpoint: url,
                        payload,
                    }, error)
                }
                //something happened when setting up the request
                else {
                    throw new StructuredError('HTTP_UNKNOWN_ERROR', {
                        message: 'Unknown error',
                        endpoint: url,
                        payload,
                    }, error)
                }
            } else {
                //Something else happened that triggered an error
                throw new StructuredError('UNKNOWN_FAILURE', {
                    message: 'Unknown error',
                    endpoint: url,
                    payload,
                }, !(error instanceof Error) ? new Error(JSON.stringify(error)) : error)
            }
        }
    }
}

export const slugIdMap = {
    "advertorial": "019c7f33-ea11-7113-b971-64fb6cde606e",
    "astacita": "019d60ee-9683-71b4-8a9b-9ad9793294c8",
    "berita-utama": "019c7f33-e955-71fe-aa65-4d2fa5a8cf2d",
    "bitung": "019c7f33-e947-70d8-81a9-5ebc863fa864",
    "bolmong": "019c7f33-e957-723f-b564-3b81dd0e87d8",
    "bolmong-raya": "019c7f33-e948-705b-ac46-b1e1f93a411d",
    "bolmut": "019c7f33-e9cf-71da-a497-c82f213dfa61",
    "bolsel": "019c7f33-e969-73fe-b2ae-ba021e6e2e8c",
    "boltim": "019c7f33-e94a-7255-8c75-296b70af41be",
    "ekbis": "019c7f33-e954-7073-ad5b-c745ed35368c",
    "esport": "019c7f33-eca6-71de-a596-8c84af72c54b",
    "goldengen": "019d60ef-1d69-7178-90ba-055a54be6dfe",
    "healthy": "019c7f33-ea2e-739b-a546-0b7c11a74468",
    "hukum": "019c7f33-e942-7078-9044-111181717fbf",
    "internasional": "019c7f33-e96d-7266-b1bf-fa337191d5e1",
    "kapol": "019c7f33-e960-7141-b009-074fa229e7bf",
    "kobong": "019d60f0-63a7-7021-99c9-2e3c8c2b10a9",
    "koenya-koenya": "019d60f1-1d12-71f6-9aad-fb5432ebdad2",
    "kotamobagu": "019c7f33-e963-708a-be3c-4852b9b814da",
    "lifestyleteknologi": "019c7f33-e961-7196-90a4-7cc9e4c3a881",
    "liputan-khusus": "019c7f33-e93c-713a-a91b-85a8b428cb42",
    "mapalus": "019d60ef-69f9-7144-b280-646a76aebb5a",
    "minahasa": "019c7f33-e951-73ef-8b4a-2f399eb76f6a",
    "minahasa-raya": "019c7f33-e934-70f7-a980-0b6891a857e1",
    "minahasa-selatan": "019c7f33-e95a-72f5-9164-7801aa8aade2",
    "minahasa-tenggara": "019c7f33-e95e-70f1-aca7-8a82e3663b22",
    "minahasa-utara": "019c7f33-e935-7125-94c8-db7f33041c92",
    "nasional": "019c7f33-e950-712f-8c35-269d2c500839",
    "nusa-utara": "019c7f33-e94d-7237-b6c1-be49ea7f96e5",
    "olahraga": "019c7f33-e94c-72d1-b948-632af7704009",
    "opini": "019c7f33-e94b-7326-abff-368ecd1c0852",
    "otomotif": "019c7f33-ea16-72ae-85c7-65e7d816b649",
    "politik": "019c7f33-e937-73f1-8be0-07c5f1bf4fa9",
    "publika": "019c7f33-e9da-7229-97e5-2c9446acc64c",
    "sangihe": "019c7f33-e964-73ca-9aab-575ce7d879f2",
    "show-celebrities": "019c7f33-e958-71b4-8aa3-48d3817342f9",
    "sitaro": "019c7f33-e94e-72d1-84c4-82331b452a85",
    "talaud": "019c7f33-e96a-731e-a6c8-2dcab48f25e0",
    "teropong": "019c7f33-e953-73ad-b4f6-baa67c3273c9",
    "tomohon": "019c7f33-e95d-7181-9031-24139087e527",
    "xpresi": "019c7f33-e9dc-722d-877d-641913ac672d"
}