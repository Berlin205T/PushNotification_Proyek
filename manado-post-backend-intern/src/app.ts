import cors from 'cors'
import express from 'express'
import { google } from 'googleapis'
import helmet from 'helmet'
import { pinoHttp } from 'pino-http'
import { config } from "./config"
import { Constants } from './constants'
import { errorHandler } from './middleware/error.middleware'
import apiRoutes from './routes'
import adminAuthRoutes from './routes/adminAuth.routes'
import { NotFoundError } from './utils/ApiError'
import createFirebaseAdmin from './utils/createFirebaseAdmin'
import createGamingHubService from './utils/createGamingHubService'
import createYoutubeService from './utils/createYoutubeService'
import loadPemKeys from './utils/loadPemKeys'
import { logger } from './utils/logger'
import MemCache from './utils/memCache'
import { encrypt } from './utils/obfuscateData'

const app = express()

//setup logger

//attach pino logger as the first-most middleware
app.use(pinoHttp({ logger }))

//core middlewares
app.use(cors({ origin: config.corsOrigin, credentials: true }))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

//middleware security

//NOTE: strict CSP is a must, and be very careful when configuring it,
//the one below here is a 'starting point', but you must ADAPT it to your needs
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"], //domains that's hosting the frontend
            styleSrc: ["'self'", "'unsafe-inline'"], //add other sources if needed
            imgSrc: ["'self'", "data:"],
            connectSrc: ["'self'"], //add the domain used by the API that's hosting this server later (?)
        }
    },
    crossOriginEmbedderPolicy: false, //disable this to avoid issues with loading some resources (like fonts, etc)
}))

//custom middlewares

//we instantiate everything here to avoid these getting reinstantiated
//every time a new request is made
// DISABLED FOR MAGANG const googleApiAuth = createGoogleAuthClient(['https://www.googleapis.com/auth/androidpublisher'])
// DISABLED FOR MAGANG const globalOAuth2State = { state: '' }
// DISABLED FOR MAGANG const googleOAuth2 = createGoogleOAuth2Client(['https://www.googleapis.com/auth/youtube.force-ssl'], globalOAuth2State)
// DISABLED FOR MAGANG const androidPublisher = google.androidpublisher({ version: 'v3', auth: googleApiAuth })
// DISABLED FOR MAGANG const youtubeApiV3 = google.youtube({ version: 'v3', auth: googleOAuth2 })
const firebaseAdmin = createFirebaseAdmin()
const firebaseRealtimeDb = firebaseAdmin.database()
const memCache = new MemCache<string>();
const gamingHubService = createGamingHubService(
    firebaseRealtimeDb,
    logger,
    config.gemink.realtimeDatabaseRootPath,
    config.gemink.leaderboardsBackupsFilePath
)

const youtubeService = createYoutubeService(logger, memCache, undefined)

loadPemKeys(config.menaraBabel.keyPairFilePath)
// DISABLED FOR MAGANG .then(async keyPair => {
// DISABLED FOR MAGANG     if (!keyPair)
// DISABLED FOR MAGANG         return logger.warn('[app] nda dapa muat PEM keys dari filesystem! nda bisa lanjut muat refresh token OAuth2 dari RTDB!')
// DISABLED FOR MAGANG 
// DISABLED FOR MAGANG     const refreshToken = await loadOAuth2FromRtdb(firebaseRealtimeDb, keyPair.privateKey)
// DISABLED FOR MAGANG 
// DISABLED FOR MAGANG     if (!refreshToken)
// DISABLED FOR MAGANG         return logger.warn('[app] refresh token kosong! nda bisa lanjut restore ke oauth2! mesti minta baru dari user')
// DISABLED FOR MAGANG 
// DISABLED FOR MAGANG     googleOAuth2.setCredentials({ refresh_token: refreshToken })
// DISABLED FOR MAGANG     logger.info('[app] sukses muat refresh token OAuth2 dari RTDB')
// DISABLED FOR MAGANG })

//this will only runs when someone triggers Google's OAuth2 authentication (used only by MPVision, )
// DISABLED FOR MAGANG googleOAuth2.on('tokens', async tokens => {
// DISABLED FOR MAGANG     logger.info({ tokens }, '[googleOAuth2] ada token baru yang diterima dari Google OAuth2')
// DISABLED FOR MAGANG     if (!tokens.refresh_token)
// DISABLED FOR MAGANG         return logger.error('[googleOAuth2] nda dapa refresh token!?! cek konfigurasi access_type')
// DISABLED FOR MAGANG 
// DISABLED FOR MAGANG     try {
// DISABLED FOR MAGANG         const keys = await loadPemKeys(config.menaraBabel.keyPairFilePath)
// DISABLED FOR MAGANG 
// DISABLED FOR MAGANG         if (!keys)
// DISABLED FOR MAGANG             return logger.warn('[googleOAuth2] nda dapa load PEM keys!, nda bisa simpang refresh token!')
// DISABLED FOR MAGANG 
// DISABLED FOR MAGANG         const encryptedRefreshTokenPkg = await encrypt(
// DISABLED FOR MAGANG             tokens.refresh_token,
// DISABLED FOR MAGANG             keys.publicKey,
// DISABLED FOR MAGANG             Constants.GAPI_OAUTH2_REFRESHTOKEN_AAD
// DISABLED FOR MAGANG         )
// DISABLED FOR MAGANG 
// DISABLED FOR MAGANG         const ref = firebaseRealtimeDb.ref(Constants.GAPI_OAUTH2_REFRESHTOKEN_RTDB_PATH)
// DISABLED FOR MAGANG         await ref.update(encryptedRefreshTokenPkg)
// DISABLED FOR MAGANG     } catch (err) {
// DISABLED FOR MAGANG         logger.error({ err }, '[googleOAuth2] gagal simpan refresh token ke RTDB:')
// DISABLED FOR MAGANG     }
// DISABLED FOR MAGANG })

app.use((req, _, next) => {
    // req.androidPublisher = androidPublisher
    req.firebaseAdmin = firebaseAdmin
    req.firebaseRealtimeDb = firebaseRealtimeDb
    // req.oauth2Client = googleOAuth2
    // req.globalOAuth2State = globalOAuth2State
    req.memCache = memCache
    req.gamingHubService = gamingHubService ?? undefined
    // req.youtubeService = youtubeService ?? undefined
    req.log = logger
    next()
})

//API routes
app.get('/', (req, res) => res.status(200).send())
app.get('/favicon.ico', (req, res) => res.status(204).send())
app.get('/health', (req, res) => res.status(200).send('OK'))
app.use('/api/v1', apiRoutes)
//this is intentionally seperated from /api/v1
app.use('/admoon', adminAuthRoutes)

//404
app.use((_, __, next) => {
    next(new NotFoundError())
})

//error handler
app.use(errorHandler)

export default app