import fs from 'fs'
import { config } from '../config'
import admin from 'firebase-admin'
import { logger } from './logger'

if (!fs.existsSync(config.tabakar.keyFilePath))
    throw new Error(`file JSON for service account Firebase nda ada di ${config.tabakar.keyFilePath}!`)

let key: object | null = null

try {
    const keyFile = fs.readFileSync(config.tabakar.keyFilePath, 'utf8')
    key = JSON.parse(keyFile)
} catch (err) {
    const error = !(err instanceof Error) ? new Error(String(err)) : err

    logger.error({ err: error }, '[ERROR] gagal baca file key JSON service account Firebase{err: error},')
    throw err
}

if (!key)
    throw new Error("key JSON service account Firebase nda valid!")

const createFirebaseAdmin = () => admin.initializeApp({
    credential: admin.credential.cert(key),
    databaseURL: config.tabakar.databaseUrl
})

export default createFirebaseAdmin