import crypto from 'crypto'
import { NextFunction, Request, Response } from "express"
import { Database } from "firebase-admin/lib/database/database"
import { androidpublisher_v3 } from 'googleapis'
import { GaxiosResponseWithHTTP2 } from 'googleapis-common'
import moment from "moment"
import appleReceiptVerify from 'node-apple-receipt-verify'
import { config } from '../config'
import { Constants } from "../constants"
import { ExternalServiceError } from '../utils/ApiError'

const inAppProductSkus: { [platform: string]: { 'in-app': string[], 'subs': string[] } } = {
    "android": {
        "in-app": ['1_bulan', '1_tahun', '6_bulan'],
        "subs": ['paket_1_bulanan', 'paket_2_enam_bulan', 'paket_3_tahunan']
    },
    "ios": {
        "in-app": [],
        "subs": ['paket_1_bulanan', 'paket_2_enam_bulan', 'paket_3_tahunan']
    },
}

const saveGooglePurchaseReceipt = async (receipt: string, mpUserId: string, rtdbInstance: Database/*, loggerInstance: pino.Logger*/) => {
    // const log = loggerInstance
    const rtdb = rtdbInstance

    if (receipt.trim().length < 1 || mpUserId.trim().length < 1)
        throw new Error('[saveGooglePurchaseReceipt] receipt ato userId kosong! langsung return lebe dulu.')

    try {
        const uuid = crypto.randomUUID()
        const ref = rtdb.ref(`${Constants.GPLAY_PURCHASING_PROCESSEDRECEIPTS_RTDB_PATH}/${uuid}`)

        await ref.set({
            mpUserId,
            receipt,
            createDate: moment.utc().toISOString(),
            modifyDate: moment.utc().toISOString(),
        })

        return;
    } catch (error) {
        const err = !(error instanceof Error) ? new Error(String(error)) : error

        err.message = `[saveGooglePurchaseReceipt] nda jadi simpan receipt! error:${err.message}`
        throw err
    }
}

const saveApplePurchaseReceipt = async (receipt: string, mpUserId: string, rtdbInstance: Database) => {
    const rtdb = rtdbInstance

    if (receipt.trim().length < 1 || mpUserId.trim().length < 1)
        throw new Error('[saveApplePurchaseReceipt] receipt ato userId kosong! langsung return lebe dulu.')

    try {
        // We reuse the same Realtime DB path to unify purchase records for both Android and iOS
        const uuid = crypto.randomUUID()
        const ref = rtdb.ref(`${Constants.GPLAY_PURCHASING_PROCESSEDRECEIPTS_RTDB_PATH}/${uuid}`)

        await ref.set({
            mpUserId,
            receipt,
            platform: 'ios',
            createDate: moment.utc().toISOString(),
            modifyDate: moment.utc().toISOString(),
        })

        return;
    } catch (error) {
        const err = !(error instanceof Error) ? new Error(String(error)) : error

        err.message = `[saveApplePurchaseReceipt] nda jadi simpan receipt! error:${err.message}`
        throw err
    }
}

export const validateGooglePurchase = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { receipt, productId, packageName, mpUserId } = req.body

        const androidPublisher = req.androidPublisher
        const firebaseRealtimeDb = req.firebaseRealtimeDb

        if (!androidPublisher) {
            req.log.warn('[validateGooglePurchase] req.androidPublisher nda ada! cek init!')
            throw new Error("codename: vGP.cowabunga")
        }

        if (!firebaseRealtimeDb) {
            req.log.warn('[validateGooglePurchase] req.firebaseRealtimeDb nda ada! cek init!')
            throw new Error('codename: vGP.mordecai')
        }

        const isSubscription = inAppProductSkus['android']['subs'].includes(productId)

        let validationResponse: GaxiosResponseWithHTTP2 | null = null
        if (isSubscription) {
            validationResponse = await androidPublisher.purchases.subscriptions.get({
                packageName: packageName,
                subscriptionId: productId,
                token: receipt
            })
        } else {
            validationResponse = await androidPublisher.purchases.products.get({
                packageName: packageName,
                productId: productId,
                token: receipt
            })
        }

        if (!validationResponse || validationResponse.status !== 200)
            throw new ExternalServiceError()

        if (isSubscription) {
            const subscriptionValidationResponse = validationResponse as
                GaxiosResponseWithHTTP2<androidpublisher_v3.Schema$SubscriptionPurchase>

            const { expiryTimeMillis, paymentState } = subscriptionValidationResponse.data
            if (!expiryTimeMillis) {
                req.log.warn('[validateGooglePurchase] expiryTimeMillis kosong ato null! nda bisa lanjut!')
                throw new Error('codename: vGP.celestial')
            }
            const isExpired = parseInt(expiryTimeMillis, 10) < Date.now()
            //paymentState: 1 = transaksi selesai, 2 = trial/gratisan, 0 = transaksi pending
            const isPaid = paymentState === 1 || paymentState === 2

            if (!isExpired && isPaid) {
                req.log.info({ productId }, '[validateGooglePurchase] langganan valid!')

                try {
                    await saveGooglePurchaseReceipt(receipt, mpUserId, firebaseRealtimeDb)
                } catch (err) {
                    req.log.error(err)

                    throw new Error('codename: vGP.banzai')
                }

                return res.json({ valid: true, receipt })
            }
        } else {
            const productValidationResponse = validationResponse as
                GaxiosResponseWithHTTP2<androidpublisher_v3.Schema$ProductPurchase>

            const { purchaseState, consumptionState } = productValidationResponse.data
            //purchaseState: 0 = transaksi selesai, 1 = transaksi batal, 2 = transaksi pending
            const isPurchased = purchaseState === 0
            //consumptionState: 0 = belum consume, 1 = so consume
            const isConsumed = consumptionState === 1

            if (isConsumed) {
                req.log.warn('[validateGooglePurchase] ini recepit so pernah di-consume sebelumnya! kemungkinan replay-attack!')
                return res.json({ valid: true, receipt })
            }

            if (isPurchased) {
                req.log.info({ productId }, '[validateGooglePurchase] pembelian in-app valid!')

                try {
                    await saveGooglePurchaseReceipt(receipt, mpUserId, firebaseRealtimeDb)
                } catch (err) {
                    req.log.error(err)

                    throw new Error('codename: vGP.kudanza')
                }

                const consumeResponse = await androidPublisher.purchases.products.consume({
                    packageName: packageName,
                    productId: productId,
                    token: receipt
                })

                if (consumeResponse.status === 204) {
                    req.log.info({ productId }, '[validateGooglePurchase] pembelian in-app berhasil di-consume!')
                    return res.json({ valid: true, receipt })
                } else {
                    req.log.warn({ productId, mpUserId, packageName, receipt }, '[validateGooglePurchase] gagal consume pembelian in-app!')
                    throw new Error('codename: vGP.leonardo')
                }
            } else {
                req.log.warn('[validateGooglePurchase] pembelian in-app nda valid!')
                throw new Error('codename: vGP.donatello')
            }
        }
    } catch (err) {
        next(err)
    }
}

appleReceiptVerify.config({
    secret: config.apple.sharedSecret,
    environment: ['production', 'sandbox'],
    ignoreExpiredError: true,
})

export const validateApplePurchase = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { receipt, productId, packageName, mpUserId } = req.body
        const firebaseRealtimeDb = req.firebaseRealtimeDb

        if (!firebaseRealtimeDb) {
            req.log.warn('[validateApplePurchase] req.firebaseRealtimeDb nda ada! cek init!')
            throw new Error('codename: vAP.mordecai')
        }

        if (packageName !== config.apple.bundleId) {
            req.log.warn({ packageName }, '[validateApplePurchase] packageName mismatch dengan config.apple.bundleId!')
            throw new Error('codename: vAP.cowabunga')
        }

        const isSubscription = inAppProductSkus['ios']['subs'].includes(productId)

        if (!isSubscription) {
            req.log.warn({ productId }, '[validateApplePurchase] productId bukan bagian dari list subscription ios yang valid!')
            throw new Error('codename: vAP.donatello')
        }

        let verifiedReceipts: appleReceiptVerify.PurchasedProducts[] = []
        try {
            verifiedReceipts = await appleReceiptVerify.validate({
                receipt: receipt
            })
        } catch (error) {
            req.log.error({ error }, '[validateApplePurchase] Apple receipt verification failed entirely!')
            throw new ExternalServiceError()
        }

        if (!verifiedReceipts || verifiedReceipts.length === 0) {
            req.log.warn('[validateApplePurchase] Receipt verified by Apple but contains no products/purchases!')
            return res.status(400).json({ valid: false, message: 'Receipt is empty' })
        }

        // Get the most recent subscription matching the requested productId
        const matchingPurchases = verifiedReceipts
            .filter(item => item.productId === productId && item.expirationDate !== undefined)
            .sort((a, b) => (b.expirationDate as number) - (a.expirationDate as number))

        if (matchingPurchases.length === 0) {
            req.log.warn({ productId }, '[validateApplePurchase] No purchase found for requested productId inside the receipt!')
            return res.status(400).json({ valid: false, message: 'Product ID mismatch' })
        }

        const latestPurchase = matchingPurchases[0]
        const isExpired = (latestPurchase.expirationDate as number) < Date.now()

        if (!isExpired) {
            req.log.info({ productId }, '[validateApplePurchase] langganan valid!')

            try {
                await saveApplePurchaseReceipt(receipt, mpUserId, firebaseRealtimeDb)
            } catch (err) {
                req.log.error(err)
                throw new Error('codename: vAP.banzai')
            }

            return res.json({ valid: true, receipt })
        } else {
            req.log.warn('[validateApplePurchase] langganan so expired!')
            return res.json({ valid: false, receipt, message: 'Subscription expired' })
        }

    } catch (err) {
        next(err)
    }
}