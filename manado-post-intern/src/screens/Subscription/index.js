// @ts-check

import database from '@react-native-firebase/database'
import { ErrorCode, useIAP } from 'react-native-iap'
import { memo, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { Alert, Animated, Easing, Platform, Pressable, ScrollView, View } from "react-native"
import RNHash, { CONSTANTS } from 'react-native-hash'
import { Path, Svg } from 'react-native-svg'
import { IMGSpinner, IcGoldCheckmark, theme } from "../../assets"
import { ChevroletBackButton, TextInter } from "../../components"
import { AuthContext } from "../../context/AuthContext"
import { Lottery } from "../Home/components"
import moment from 'moment'
import axios from 'axios'
import { BACKEND_API_BASE_URL } from '../../utils'
import { SafeAreaView } from 'react-native-safe-area-context'
/** @typedef {import('../../routes').RoutesParam} RoutesParam */

/** @type {{[platform: string]: {'in-app': string[], 'subs': string[]}}} */
const inAppProductSkus = {
    "android": {
        "in-app": ['1_bulan', '1_tahun', '6_bulan'],
        "subs": ['paket_1_bulanan', 'paket_2_enam_bulan', 'paket_3_tahunan']
    },
    "ios": {
        "in-app": [],
        "subs": []
    },
}

/** @param {string} billingCycle */
const formatBillingCycle = billingCycle => {
    const period = billingCycle.replace('P', '')

    const value = period.slice(0, -1)
    const unit = period.slice(-1)

    switch (unit) {
        case 'M':
            return `${value} Bulan`
        case 'Y':
            return `${value} Tahun`
        default:
            return billingCycle
    }
}

/**
 * @param {{
 * width: number,
 * height: number,
 * color: string,
 * }} Props
 */
const RefreshIcon = ({ width, height, color }) => <Svg width={width} height={height} viewBox='0 0 16 16' fill='none'>
    <Path
        d="M2.35 13.65C3.8 15.1 5.79 16 8 16C10.1217 16 12.1566 15.1571 13.6569 13.6569C15.1571 12.1566 16 10.1217 16 8C16 5.87827 15.1571 3.84344 13.6569 2.34315C12.1566 0.842854 10.1217 0 8 0C4.27 0 1.16 2.55 0.27 6H2.35C3.17 3.67 5.39 2 8 2C9.5913 2 11.1174 2.63214 12.2426 3.75736C13.3679 4.88258 14 6.4087 14 8C14 9.5913 13.3679 11.1174 12.2426 12.2426C11.1174 13.3679 9.5913 14 8 14C6.34 14 4.86 13.31 3.78 12.22L7 9H0V16L2.35 13.65Z"
        fill={color}
    />
</Svg>

const InitialLoadingOverlay = memo(() => {
    const spinValue = useRef(new Animated.Value(0)).current;
    const spin = spinValue.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg']
    })

    useEffect(() => {
        console.log('[LoadingOverlay] mounted!')

        Animated.loop(Animated.timing(
            spinValue,
            { toValue: 1, duration: 500, easing: Easing.linear, useNativeDriver: true }
        )).start()

        return () => {
            console.log('[LoadingOverlay] unmounting!')
            spinValue.stopAnimation();
        }
    }, [spinValue]);

    return <View style={{
        position: 'absolute',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    }}>
        <Animated.Image
            source={IMGSpinner}
            style={{
                width: 100,
                height: 100,
                transform: [{ rotate: spin }]
            }}
        />
    </View>
})

const HeaderSection = memo(
    /**
     * @param {{
     * onRefresh: () => void,
     * }} Props
     */
    ({ onRefresh }) => <View style={{ flexDirection: 'row', paddingHorizontal: 22, marginVertical: 16, }}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
            <ChevroletBackButton />
        </View>
        <View style={{ flex: 2, alignItems: 'center', justifyContent: 'center' }}>
            <TextInter style={{ fontSize: 24, fontFamily: 'Roboto', fontWeight: '700', color: theme.colors.MPGrey2 }}>Subscription</TextInter>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'center' }}>
            <Pressable style={{ flex: 1, justifyContent: 'center', paddingLeft: 25 }} onPress={onRefresh}>
                <RefreshIcon width={20} height={20} color={theme.colors.MPGrey2} />
            </Pressable>
        </View>
    </View>)

const Benefits = [
    "Akses E-Koran terupdate setiap hari",
    "Berkesempatan mendapatkan undian yang diundi setiap bulan",
    "Mendapatkan promo khusus"
].map((text, idx) => <View key={idx} style={{
    flexDirection: "row",
    alignItems: "center",
    padding: 4,
    backgroundColor: '#EFEEEE',
    borderRadius: 4,
    marginBottom: 8,
}}>
    <IcGoldCheckmark />

    <View style={{ width: 8 }} />

    <TextInter style={{ fontSize: 14, fontFamily: theme.fonts.inter.medium, color: theme.colors.grey1, flexShrink: 1, }}>
        {text}
    </TextInter>
</View>)

const SubscriptionOfferButtonAndroid = memo(
    /**
     * @param {{
     * subProduct: import('react-native-iap').ProductSubscription,
     * onButtonPress: (product: import('react-native-iap').ProductSubscriptionAndroid) => Promise<void>,
     * isSubscriptionActive: boolean,
     * }} Props
     */
    ({ subProduct, onButtonPress, isSubscriptionActive }) => {
        if (Platform.OS !== "android")
            return <View></View>

        const item = /** @type {import("react-native-iap").ProductSubscriptionAndroid} */ (subProduct)

        const price = item.displayPrice
        const offerDetails = item.subscriptionOfferDetailsAndroid[0]
        const pricingPhase = offerDetails.pricingPhases.pricingPhaseList[0]
        const billingCycle = formatBillingCycle(pricingPhase.billingPeriod)

        const onPress = useCallback(() => {
            if (isSubscriptionActive)
                return;

            onButtonPress(item)
        }, [item, isSubscriptionActive])

        return <Pressable
            style={{
                marginTop: 16,
                marginHorizontal: 8,
                backgroundColor: '#024D91',
                borderRadius: 8,
                padding: 16,
                shadowColor: '#000',
                shadowOffset: {
                    width: 0,
                    height: 2,
                },
                shadowOpacity: 0.2,
                shadowRadius: 2.5,
                elevation: 5,
            }}
            onPress={onPress}>
            <TextInter style={{ fontSize: 26, fontWeight: 'bold', color: theme.colors.white }}>
                {billingCycle} {isSubscriptionActive ? '(Aktif)' : ''}
            </TextInter>
            <TextInter style={{ fontSize: 16, fontWeight: '600', color: theme.colors.white }}>
                {price} / {billingCycle}
            </TextInter>

            {/* subscription details subsection */}
            <View style={{ marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', }}>
                {[
                    `• Ditagih setiap ${billingCycle}`,
                    `• Pembaruan otomatis setiap periode`,
                    `• Pembayaran akan diproses melalui akun Google Play`,
                    `• Dapat dibatalkan kapan saja melalui Google Play`
                ].map((text, i) =>
                    <TextInter key={i} style={{ fontSize: 12, color: theme.colors.white, marginBottom: 4, }}>{text}</TextInter>
                )}
            </View>

            {/* benefits subsection */}
            <View style={{ marginTop: 16 }}>
                <TextInter style={{ fontSize: 14, fontWeight: '600', color: theme.colors.white, marginBottom: 8 }}>
                    Manfaat langganan:
                </TextInter>
                {[
                    `• Akses penuh ke e-koran harian`,
                    // `• Akses penuh fitur ringkas`,
                    `• Akses penuh fitur chat dengan ai`,
                    `• Akses penuh fitur text menjadi suara dengan ai`,
                    `• Kesempatan ikut undian bulanan`
                ].map((text, i) =>
                    <TextInter key={i} style={{ fontSize: 12, color: theme.colors.white, marginBottom: 4, }}>{text}</TextInter>
                )}
            </View>
        </Pressable>
    })

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'Subscription'>} Param */
const Subscription = ({ navigation, route }) => {
    const { mpUser, user, dangerouslySetMpUser } = useContext(AuthContext)
    const [winner, setWinner] = useState(/** @type {{email: string, name: string}[] | null} */(null))
    //this is a state and not a React.Ref because this is planned to also be used to conditionally show a loading overlay
    //over the entire screen.
    const [isPurchasing, setIsPurchasing] = useState(false)
    //we don't necessarily want a rerender just to prevent a button from being spammed, so the variable used to check
    //whether the user has pressed refreshing is gonna be a React.Ref instead of a state.
    //
    //this ensures that the handleOnRefresh function can still prevent button spam whilst not causing the entire UI
    //to rerender just because of this
    const isRefreshingRef = useRef(false)

    //-----------------react-native-iap STUFFS--------------------------

    const onPurchaseSuccess = useCallback(
        /** @param {import("react-native-iap").Purchase} purchase */
        async purchase => {
            console.log(`[onPurchaseSuccess] purchase:`, purchase.ids)
            try {
                if (purchase.purchaseState === 'pending') {
                    setIsPurchasing(false)
                    return Alert.alert(
                        'Menunggu Pembayaran',
                        'Pembayaran Anda sedang diproses. Silakan selesaikan pembayaran untuk mengaktifkan langganan Anda.'
                    )
                }

                if (!purchase.purchaseToken) {
                    setIsPurchasing(false)
                    return Alert.alert(
                        'Ralat',
                        'Terdapat kesalahan pada pembelian dengan Google Play, mohon dicoba beberapa saat lagi. (error code: PTN)'
                    )
                }

                if (Platform.OS === 'android') {
                    const purchaseAndroid = /** @type {import('react-native-iap').PurchaseAndroid} */ (purchase)

                    if (!purchaseAndroid.packageNameAndroid) {
                        setIsPurchasing(false)
                        return Alert.alert(
                            'Ralat',
                            'Terdapat kesalahan pada pembelian dengan Google Play, mohon dicoba beberapa saat lagi. (error code: APN)'
                        )
                    }

                    console.log('[Subscription]: onPurchaseSuccess: validation payload: ', {
                        google: {
                            packageName: purchaseAndroid.packageNameAndroid,
                            purchaseToken: purchase.purchaseToken,
                            accessToken: 'WILL_BE_INSERTED_LATER',
                            isSub: true,
                            sku: purchaseAndroid.productId
                        }
                    })

                    const userFirebaseIdToken = await user?.getIdToken()

                    if (!userFirebaseIdToken) {
                        setIsPurchasing(false)
                        return Alert.alert(
                            'Ralat',
                            'Terjadi kesalahan saat mengambil identitas pengguna, mohon dicoba beberapa saat lagi. (error code: FTN)'
                        )
                    }

                    const url = BACKEND_API_BASE_URL + '/subscriptions/verifyTransaction'
                    const payload = {
                        receipt: purchase.purchaseToken,
                        productId: purchaseAndroid.productId,
                        packageName: purchaseAndroid.packageNameAndroid,
                        mpUserId: mpUser?.uid,
                    }
                    const headers = {
                        'Content-Type': 'application/json',
                        'Authorization': 'Bearer ' + userFirebaseIdToken
                    }

                    console.log('[Subscription]: onPurchaseSuccess: validating transaction to backend: ', url, payload, headers)

                    const validationResult = await axios.post(url, payload, { headers })

                    if (!validationResult) {
                        setIsPurchasing(false)
                        return Alert.alert(
                            'Ralat',
                            'Terdapat kesalahan pada pembelian dengan Google Play, mohon dicoba beberapa saat lagi. (error code: VLF)'
                        )
                    }

                    console.log('[Subscription]: onPurchaseSuccess: validation result: ', validationResult.data)

                    //process subscription purchase
                    let expireDate = ''

                    if (purchase.productId === 'paket_1_bulanan')
                        expireDate = moment().utc().add(1, 'month').toISOString()
                    else if (purchase.productId === 'paket_2_enam_bulan')
                        expireDate = moment().utc().add(6, 'months').toISOString()
                    else if (purchase.productId === 'paket_3_tahunan')
                        expireDate = moment().utc().add(1, 'year').toISOString()
                    else
                        expireDate = moment().utc().add(1, 'day').toISOString() //fallback, should never reach this

                    const userSubRef = database().ref(`/users/${mpUser?.uid}/subscription/`)
                    await userSubRef.update({
                        productId: purchase.productId,
                        orderId: purchase.transactionId,
                        purchaseDate: moment(purchase.transactionDate).toISOString(),
                        expireDate,
                        isExpired: false,
                    })

                    dangerouslySetMpUser?.(
                        {
                            subscription: {
                                expireDate,
                                isExpired: false,
                                orderId: purchase.transactionId ?? '',
                                productId: purchase.productId,
                                purchaseDate: moment(purchase.transactionDate).toISOString(),
                            }
                        },
                        "updating user's subscription status and data"
                    )

                    await iap_finishTransaction({ purchase: purchase, isConsumable: false })
                    await iap_getActiveSubscriptions()

                    Alert.alert(
                        'Berhasil!',
                        'Pembelian Anda berhasil! Terima kasih telah berlangganan Manado Post Digital Premium.'
                    )
                    setIsPurchasing(false)
                } else {
                    //TODO: handle successfull purchase flow on iOS here
                }
            } catch (err) {
                setIsPurchasing(false)
                const error = !(err instanceof Error) ? new Error(String(err)) : err

                console.error('[Subscription] onPurchaseSuccess: error:', error, '\n\nstack:', error.stack)
            }
        }, [])

    const onPurchaseError = useCallback(
        /** @param {import("react-native-iap").PurchaseError} purchaseError */
        async purchaseError => {
            console.log(`[onPurchaseError] purchaseError:`, purchaseError)
            try {
                const errCode = purchaseError.code
                const msg = purchaseError.message

                if (Platform.OS === 'android') {
                    if (errCode === ErrorCode.UserCancelled) {
                        console.error('[Subscription] onPurchaseError: user cancelled the purchase, additional message:', msg)
                        setIsPurchasing(false)
                        return; //skips the generic alert down below
                    } else if (errCode === ErrorCode.AlreadyOwned) {
                        console.error('[Subscription] onPurchaseError: item is already owned, additional message:', msg)
                        await iap_getActiveSubscriptions()
                        Alert.alert('Ralat', 'Item telah dibeli sebelumnya.')
                        setIsPurchasing(false)
                        return; //skips the generic alert down below
                    } else if (errCode === ErrorCode.ItemUnavailable) {
                        console.error('[Subscription] onPurchaseError: item is unavailable, additional message:', msg)
                    } else if (errCode === ErrorCode.ServiceError) {
                        console.error('[Subscription] onPurchaseError: service error, additional message:', msg)
                    } else if (errCode === ErrorCode.DeveloperError) {
                        console.error('[Subscription] onPurchaseError: developer error, additional message:', msg)
                    } else if (errCode === ErrorCode.SkuNotFound) {
                        console.error('[Subscription] onPurchaseError: sku not found, additional message:', msg)
                    } else {
                        console.error('[Subscription] onPurchaseError: unknown error code, additional message:', msg)
                    }
                    setIsPurchasing(false)
                }
            } catch (err) {
                const error = !(err instanceof Error) ? new Error(String(err)) : err

                console.error('[Subscription] onPurchaseError: error:', error, '\n\nstack:', error.stack)
            }

            Alert.alert(
                'Ralat',
                'Terdapat kesalahan pada pembelian dengan Google Play, mohon dicoba beberapa saat lagi. (error code: PCE)'
            )

            setIsPurchasing(false)
        }, [])

    const {
        activeSubscriptions: iap_activeSubscriptions,
        availablePurchases: iap_availablePurchases,
        connected: iap_connected,
        fetchProducts: iap_fetchProducts,
        finishTransaction: iap_finishTransaction,
        getActiveSubscriptions: iap_getActiveSubscriptions,
        getAvailablePurchases: iap_getAvailablePurchases,
        getPromotedProductIOS: iap_getPromotedProductIOS,
        hasActiveSubscriptions: iap_hasActiveSubscriptions,
        products: iap_products,
        requestPurchase: iap_requestPurchase,
        requestPurchaseOnPromotedProductIOS: iap_requestPurchaseOnPromotedProductIOS,
        restorePurchases: iap_restorePurchases,
        subscriptions: iap_subscriptions,
        promotedProductIOS: iap_promotedProductIOS,
    } = useIAP({ onPurchaseSuccess, onPurchaseError })

    const activeProductIds = useMemo(() =>
        new Set(iap_activeSubscriptions.map(sub => sub.productId)), [iap_activeSubscriptions])

    //-----------------USER INTERACTION HANDLERS--------------------------

    const handleSubscribeAndroid = useCallback(
        /** @param {import("react-native-iap").ProductSubscriptionAndroid} subscriptionProduct */
        async subscriptionProduct => {
            if (Platform.OS !== 'android')
                return console.warn(`[Subscription] handleSubscribeAndroid only works on Android! current platform is: ${Platform.OS}`)

            if (!iap_connected)
                return console.warn(`[Subscription] handleSubscribeAndroid: iap is not connected!`)

            if (isPurchasing)
                return console.warn(`[Subscription] handleSubscribeAndroid: already purchasing, ignoring duplicate request...`)

            console.log(`[Subscription] handleSubscribeAndroid: subscribing to ${subscriptionProduct.id}`)

            try {
                setIsPurchasing(true)
                const skus = [subscriptionProduct.id]
                const subscriptionOffers = (subscriptionProduct.subscriptionOfferDetailsAndroid ?? [])
                    .map(offer => ({
                        sku: subscriptionProduct.id,
                        offerToken: offer.offerToken
                    }))

                if (subscriptionOffers.length === 0)
                    return Alert.alert('Ralat!', 'Kesalahan pada sistem Play Store, mohon dicoba kembali beberapa saat lagi. (error code: SL0)')

                const userId = mpUser?.uid ?? 'unknown_user'
                const hashedUserId = await RNHash.hashString(userId, CONSTANTS.HashAlgorithms.sha256)

                const obfuscatedAccountId = hashedUserId
                const obfuscatedProfileId = hashedUserId

                await iap_requestPurchase({
                    request: {
                        google: { skus, subscriptionOffers, obfuscatedAccountId, obfuscatedProfileId, }
                    },
                    type: "subs",
                })
            } catch (err) {
                setIsPurchasing(false)
                const error = !(err instanceof Error) ? new Error(String(err)) : err

                console.error('[Subscription] handleSubscribeAndroid: error:', error, '\n\nstack:', error.stack)
            }
        }, [mpUser, iap_requestPurchase, isPurchasing, iap_connected])

    const handleSubscribeIos = useCallback(
        /** @param {import("react-native-iap").ProductSubscriptionAndroid} subscriptionProduct */
        async subscriptionProduct => {
            if (Platform.OS !== 'ios')
                return console.warn(`[Subscription] handleSubscribeIos only works on iOS! current platform is: ${Platform.OS}`)

            if (!iap_connected)
                return console.warn(`[Subscription] handleSubscribeIos: iap is not connected!`)

            if (isPurchasing)
                return console.warn(`[Subscription] handleSubscribeIos: already purchasing, ignoring duplicate request...`)

            console.log(`[Subscription] handleSubscribeIos: subscribing to ${subscriptionProduct.id}`)

            try {
                setIsPurchasing(true)
                
                //TODO: iOS specific data preparation and implementation

                await iap_requestPurchase({
                    request: {
                        // google: { skus, subscriptionOffers, obfuscatedAccountId, obfuscatedProfileId, }

                        // TODO: pass the prepared data here
                        // apple: {}
                    },
                    type: "subs",
                })
            } catch (err) {
                setIsPurchasing(false)
                const error = !(err instanceof Error) ? new Error(String(err)) : err

                console.error('[Subscription] handleSubscribeIos: error:', error, '\n\nstack:', error.stack)
            }
        }, [mpUser, iap_requestPurchase, isPurchasing, iap_connected])

    const handleOnRefresh = useCallback(async () => {
        console.log('[Subscription] handleOnRefresh: refreshing...')

        try {
            if (isRefreshingRef.current)
                return;

            if (!iap_connected)
                return console.error('[Subscription] handleOnRefresh: iap is not connected!')

            console.log('[Subscription] handleOnRefresh: refreshing...')
            isRefreshingRef.current = true

            await Promise.all([
                //this returns Promise<void>
                iap_fetchProducts({ skus: inAppProductSkus['android'].subs, type: 'subs' }),
                //this returns Promise<void>
                iap_fetchProducts({ skus: inAppProductSkus['android']['in-app'], type: 'in-app' }),
                //this returns Promise<ActiveSubscription[]>, but we're not gonna use its result
                //because it'll automatically get populated into iap_subscriptions state from useIAP
                iap_getActiveSubscriptions()
            ])

            isRefreshingRef.current = false
        } catch (err) {
            isRefreshingRef.current = false
            const error = !(err instanceof Error) ? new Error(String(err)) : err

            console.error('[Subscription] handleOnRefresh: error:', error, '\n\nstack:', error.stack)
        }
    }, [iap_connected])

    //-----------------COMPONENT LIFECYCLE AND STATE CHANGES LISTENERS--------------------------

    useEffect(() => {
        if (!iap_connected)
            return;

        /** @param {{'in-app': string[], 'subs': string[]}} params */
        const iapAndroidInit = async ({ "in-app": inAppSkus, subs: subsSkus }) => {
            if (Platform.OS !== "android")
                return null

            console.log(`[Subscription] iapAndroidInit: fetching: `, inAppSkus, subsSkus)

            await Promise.all([
                //this returns Promise<void>
                iap_fetchProducts({ skus: subsSkus, type: 'subs' }),
                //this returns Promise<void>
                iap_fetchProducts({ skus: inAppSkus, type: 'in-app' }),
                //this returns Promise<ActiveSubscription[]>, but we're not gonna use its result
                //because it'll automatically get populated into iap_subscriptions state from useIAP
                iap_getActiveSubscriptions()
            ])

            return null
        }

        /** @param {{'in-app': string[], 'subs': string[]}} params */
        const iapIosInit = async ({ "in-app": inAppSkus, subs: subsSkus }) => {
            if (Platform.OS !== 'ios')
                return null

            //TODO: implement iOS In-App Purchase initialization

            // await Promise.all([
            //     //iOS stuff here
            // ])

            return null
        }

        const iapInit = async () => {
            console.log('[Subscription] iapInit: initializing iap...')

            try {
                const results = /** @type {PromiseRejectedResult[]} */(await Promise.allSettled([
                    iapAndroidInit(inAppProductSkus['android']),
                    iapIosInit(inAppProductSkus['ios'])
                ])).filter(result => result.status === 'rejected')

                if (results.length > 0) {
                    const errors = results.map(reject => reject.reason)

                    throw new AggregateError(errors, 'Error occured during iap init')
                }
            } catch (err) {
                const error = !(err instanceof Error) ? new Error(JSON.stringify(err)) : err

                console.error('[Subscription] Component Mount effect: iapInit: error! ', error.message)

                if (error instanceof AggregateError) {
                    console.error('[Subscription] AggregateError details:')
                    error.errors.forEach((e, i) =>
                        console.error(`\n---\n[${i}]`, '\nerror:', e.message, '\nstack:', e.stack)
                    )
                } else {
                    console.error('\nstack:', error.stack)
                }
            }
        }

        iapInit()
    }, [iap_connected])

    useEffect(() => {
        if (!iap_connected)
            return;

        if (winner !== null)
            return;

        const lotterWinnerRef = database().ref('/lottery/winner/')
        lotterWinnerRef.on('value', snapshot => {
            if (!snapshot.exists())
                return;

            /** @type {{email: string, name: string}[] | null} */
            const data = snapshot.val()

            if (!data)
                return;

            setWinner(data)
        })

        return () => lotterWinnerRef.off('value')
    }, [iap_connected, winner])

    //-----------------INLINED COMPONENTS TO PREVENT TOO MUCH INDENTATION--------------------------

    const SubscriptionStatus = useMemo(() => {
        console.log('[Subscription] SubscriptionStatus: mpUser: ', mpUser)
        const subscription = mpUser?.subscription

        if (!subscription)
            return <TextInter style={{ fontSize: 14, color: theme.colors.grey1 }}>Berlangganan sekarang</TextInter>

        const word = (() => {
            switch (subscription.productId) {
                case 'paket_1_bulanan':
                    return 'Anda berlangganan paket 1 bulan'
                case 'paket_2_enam_bulan':
                    return 'Anda berlangganan paket 6 bulan'
                case 'paket_3_tahunan':
                    return 'Anda berlangganan paket 1 tahun'
                case '1_bulan_percobaan':
                    return 'Anda dalam masa percobaan 1 bulan'
                default:
                    return 'Berlangganan sekarang'
            }
        })()

        return <>
            {!subscription.isExpired && <View style={{
                width: '100%',
                borderRadius: 8,
                padding: 10,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: theme.colors.grey1,
                marginBottom: 8,
            }}>
                <TextInter style={{ flex: 1, fontSize: 12, color: theme.colors.fontLight }}>
                    Langganan akan habis dalam 28 hari lagi
                </TextInter>
            </View>}

            <TextInter style={{ fontSize: 14, color: theme.colors.grey1 }}>
                {subscription.isExpired ? 'Paket langganan anda telah habis. Silahkan berlangganan kembali ' : word}
            </TextInter>
        </>
    }, [mpUser?.subscription])

    const SubscriptionOfferList = useMemo(() => iap_subscriptions.map((product, i) =>
        <SubscriptionOfferButtonAndroid
            key={i}
            onButtonPress={Platform.OS === 'android' ? handleSubscribeAndroid : handleSubscribeIos}
            subProduct={product}
            isSubscriptionActive={activeProductIds.has(product.id)}
        />
    ), [iap_subscriptions, handleSubscribeAndroid, activeProductIds])

    const BodySection = useMemo(() => <View style={{ flex: 1 }}>
        <Lottery item={winner} />

        <View style={{ height: 8 }} />

        <View style={{ marginHorizontal: 24 }}>
            {SubscriptionStatus}

            <TextInter style={{ fontSize: 14, color: theme.colors.MPBlue1, fontFamily: theme.fonts.inter.semiBold }}>
                Manado Post Digital Premium
            </TextInter>

            <View style={{ height: 8 }} />

            <TextInter style={{ fontSize: 14, color: theme.colors.grey1 }}>
                Berlangganan bersifat opsional dan menyediakan akses ke fitur-fitur premium seperti E-Koran, lotere bulanan,
                dan promo khusus. Anda masih dapat mengakses konten gratis tanpa berlangganan.
            </TextInter>

            <View style={{ height: 8 }} />

            {Benefits}

            <TextInter style={{ fontSize: 14, fontFamily: theme.fonts.inter.medium, color: theme.colors.grey1, flexShrink: 1, }}>
                Langganan dapat dibatalkan kapan saja melalui Google Play.
            </TextInter>
        </View>

        <View style={{ height: 8 }} />

        <View style={{ marginBottom: 24 }}>{SubscriptionOfferList}</View>
    </View>, [winner, mpUser?.subscription, SubscriptionOfferList])

    return <SafeAreaView style={{ flex: 1 }}>
        {(iap_connected && winner !== null) && <ScrollView style={{ flex: 1, backgroundColor: theme.colors.white }}>
            <HeaderSection onRefresh={handleOnRefresh} />
            {BodySection}
        </ScrollView>}

        {(!iap_connected || isPurchasing) && <InitialLoadingOverlay />}
    </SafeAreaView>
}

export default Subscription