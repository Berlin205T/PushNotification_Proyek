import pino from "pino";
import { config } from "../config";
import { Constants } from "../constants";

const isProduction = config.nodeEnv === 'production'
const logFilePath = Constants.POGGERS_LOGFILEPATH

const destination = isProduction ? pino.destination(logFilePath) : undefined

export const logger = pino({
    level: isProduction ? 'info' : 'debug',
    ...(!isProduction && {
        transport: {
            target: require.resolve('pino-pretty'),
            options: { colorize: true, translateTime: 'SYS:yyyy-mm-dd HH:MM:ss', ignore: 'pid,hostname' }
        }
    }),
    redact: ['req.headers.authorization', 'req.headers.cookie'],
}, destination)

export const logDestination = destination