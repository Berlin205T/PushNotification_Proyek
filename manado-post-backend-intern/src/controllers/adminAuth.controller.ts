import { NextFunction, Request, Response } from "express"
import { Database } from 'firebase-admin/database'
import jwt from 'jsonwebtoken'
import pino from 'pino'
import { config } from "../config"
import { Constants } from '../constants'
import { EncryptionResult, KeyPair } from '../types/utils/obfuscateData'
import { UnauthorizedError } from '../utils/ApiError'
import loadPemKeys from '../utils/loadPemKeys'
import MemCache from '../utils/memCache'
import { decrypt } from '../utils/obfuscateData'

let activeFetchPromise: Promise<string[] | null> | null = null

const isAdminEmail = async (
    memcacheInstance: MemCache<string>,
    rtdbInstance: Database,
    loggerInstance: pino.Logger,
    emailStringToCheck: string
) => {
    let emailList: string[] | null = null

    if (memcacheInstance.has(Constants.ATMIN_EMAILLIST_MEMKEY)) {
        try {
            emailList = JSON.parse(memcacheInstance.get(Constants.ATMIN_EMAILLIST_MEMKEY) ?? 'null')
        } catch (err) {
            loggerInstance.error({ err }, '[isAdminEmail] nda bisa parsing data email dari memcache!')
            emailList = null
        }
    }

    if (!emailList) {
        loggerInstance.info('[isAdminEmail] daftar email nda ada di memcache, ambe dari rtdb')

        if (!activeFetchPromise) {
            activeFetchPromise = (async (): Promise<string[] | null> => {
                try {
                    const ref = rtdbInstance.ref(Constants.ATMIN_EMAILLIST_RTDB_PATH)
                    const refVal = await ref.once('value')

                    if (!refVal.exists())
                        throw new Error('GAWAT! nda ada daftar email admin di rtdb!')

                    const encodedEmailList: EncryptionResult = refVal.val()
                    let pemKeys: KeyPair | null = null

                    try {
                        pemKeys = await loadPemKeys(config.menaraBabel.keyPairFilePath)
                    } catch (err) {
                        loggerInstance.error({ err }, '[isAdminEmail]')
                    }

                    if (!pemKeys)
                        throw new Error('GAWAT! nda bisa muat key enkripsi for mo dekripsi daftar admin!')

                    let emailListJson: string | null = null

                    try {
                        emailListJson = await decrypt(encodedEmailList, pemKeys.privateKey, config.menaraBabel.privateKeyPassphrase)
                    } catch (err) {
                        loggerInstance.error({ err }, '[isAdminEmail]')
                    }

                    if (!emailListJson)
                        throw new Error('gagal dekripsi data daftar admin dari rtdb!')

                    let list: string[] = []

                    try {
                        list = JSON.parse(emailListJson)

                        memcacheInstance.set(Constants.ATMIN_EMAILLIST_MEMKEY, emailListJson)
                    } catch (err) {
                        loggerInstance.error({ err }, '[isAdminEmail] nda bisa parsing data email dari rtdb!')

                        //at this point, we'll just give up and returns an empty list
                        list = []
                    }

                    activeFetchPromise = null
                    return list
                } catch (err) {
                    loggerInstance.error({ err })
                    activeFetchPromise = null
                    return null
                }
            })()

            emailList = await activeFetchPromise
        } else {
            loggerInstance.warn('[isAdminEmail] nunggu fetch daftar email yang lagi aktif')

            emailList = await activeFetchPromise
        }
    }

    return emailList?.includes(emailStringToCheck) ?? false
}

export const adminLoginWithFirebase = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { token: idToken } = req.body

        if (!idToken)
            throw new UnauthorizedError('mesti ada token!')

        const admin = req.firebaseAdmin

        if (!admin)
            throw new Error('firebase admin nda ada di Request! cek init!')

        const decodedToken = await admin.auth().verifyIdToken(idToken)
        const { email, uid } = decodedToken

        if (!email)
            throw new UnauthorizedError('nda ada data email di token!')

        if (!req.memCache)
            throw new Error('memCache nda ada di request!')

        if (!req.firebaseRealtimeDb)
            throw new Error('rtdb nda ada di request!')

        if (!req.log)
            throw new Error('logger nda ada di request!')

        if (!await isAdminEmail(req.memCache, req.firebaseRealtimeDb, req.log, email))
            throw new UnauthorizedError('bukang email admin!')

        const payload = {
            uid,
            email,
            iss: 'manadopost-backend',
        }

        const customToken = jwt.sign(payload, config.jwt.secret, {
            expiresIn: config.jwt.secondsExpiresIn
        })

        res.json({ token: customToken })
    } catch (err) {
        next(err)
    }
}