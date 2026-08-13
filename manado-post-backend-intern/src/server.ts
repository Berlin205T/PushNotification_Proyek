import { config } from './config'
import { logDestination, logger } from './utils/logger'
import { generateAndSaveKeys } from './utils/obfuscateData'
import https from 'https'
import http from 'http'
import fs from 'fs'
import { IncomingMessage } from 'http'
import { ServerResponse } from 'http'
const SERVER_VERSION = '31mar2026.4.leadstatempties'

const main = async () => {
    if (process.argv.includes('--genKey')) {
        logger.info('Mode Genkii!')

        const destinationPath = config.menaraBabel.keyPairFilePath
        const passphrase = config.menaraBabel.privateKeyPassphrase
        await generateAndSaveKeys(destinationPath, passphrase)

        logger.info(`public deng private key so berhasil generate, ta simpan di ${destinationPath}`)
        logger.info('Eksekusi langsung mati disini, start ulang server mar nda pake --genKey')
        return;
    }

    //we lazy import the app module to prevent any stuff from it to automatically run when
    //it's imported. this avoids it from interfering with the --genKey argument processing
    //above
    const { default: app } = await import('./app')

    let srv: https.Server<
        typeof IncomingMessage,
        typeof ServerResponse
    > | http.Server<
        typeof IncomingMessage,
        typeof ServerResponse
    > | null = null

    if (config.nodeEnv === 'production') {
        const key = fs.readFileSync(config.https.privkeyFilePath)
        const cert = fs.readFileSync(config.https.fullchainCertificateFilePath)

        srv = https.createServer({ key, cert }, app).listen(config.port, () => {
            logger.info(`Server production versi ${SERVER_VERSION} bajalang di port ${config.port} (${config.nodeEnv})`)
        })
    } else if (config.nodeEnv === 'development') {
        srv = app.listen(config.port, () => {
            logger.info(`Server versi ${SERVER_VERSION} bajalang di port ${config.port} (${config.nodeEnv})`)
        })
    }

    if (!srv)
        return logger.error('GAWAT! server nda berhasil start, so nda ada instance server yang jalan!')

    if (config.nodeEnv === 'production' && logDestination) {
        logger.info('dapa deteksi mode production, otw setting handler SIGHUP for log rotation')

        process.on('SIGHUP', () => {
            logger.info('dapa SIGHUP, mo rotate log file...')
            logDestination?.reopen()
            logger.info('log file berhasil torang reopen pas SIGHUP')
        })
    }

    //SIGTERM is sent by the OS when the container is being shutdown for example
    process.on('SIGTERM', () => {
        logger.info('kena SIGTERM!, server dimatikan...')

        srv.close(() => {
            logger.info('server akhirnya mati')

            //they recommends we run this when using pino.destination
            logDestination?.flushSync()
        })
    })
}

main()