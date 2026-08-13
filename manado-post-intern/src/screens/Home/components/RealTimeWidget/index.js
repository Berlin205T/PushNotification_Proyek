// @ts-check
import database from '@react-native-firebase/database'
import React, { useCallback, useEffect, useState } from 'react'
import { Dimensions, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { IMGCengkeh1, IMGKopra, IMGNilam, IMGPPala, IMGUptrend, IMGDowntrend } from '../../../../assets'

const { width } = Dimensions.get('window')
const CARD_WIDTH = width * 0.8
const CARD_HEIGHT = 145

const commodityList = [
    { id: '9', commodity: 'cengkeh', title: 'Cengkeh', image: IMGCengkeh1 },
    { id: '7', commodity: 'kopra', title: 'Kopra', image: IMGKopra },
    { id: '6', commodity: 'nilam', title: 'Nilam', image: IMGNilam },
    { id: '8', commodity: 'pala', title: 'Pala', image: IMGPPala },
    { id: 'TAIL', commodity: 'TAIL', title: '', image: null },
]

/** @param {{parentNav: import('@react-navigation/native').NavigationProp<import('@react-navigation/native').ParamListBase>}} Props */
const RealTimeWidget = ({ parentNav }) => {
    const [prices, setPrices] = useState(/** @type {{[key: string]: {currentPrice: number, trend: string}}} */({}))

    useEffect(() => {
        const refs = commodityList.map(el => ({
            key: el.commodity,
            ref: database().ref(`realTimePrice/v2/${el.commodity}/actual`)
        }))

        refs.forEach(({ key, ref }) => {
            ref.on('value', snap => {
                const dataObj = snap.val()
                if (!dataObj) return

                // sort tanggal
                const dateKeys = Object.keys(dataObj).sort()
                if (dateKeys.length === 0) return

                const lastDate = dateKeys[dateKeys.length - 1]
                const prevDate = dateKeys.length > 1 ? dateKeys[dateKeys.length - 2] : null

                const lastPrice = dataObj[lastDate]
                const prevPrice = prevDate ? dataObj[prevDate] : null

                // hitung trend
                let trend = 'stable'
                if (prevPrice !== null) {
                    if (lastPrice > prevPrice) trend = 'up'
                    else if (lastPrice < prevPrice) trend = 'down'
                }

                setPrices(prev => ({
                    ...prev,
                    [key]: {
                        currentPrice: lastPrice,
                        trend
                    }
                }))
            })
        })

        return () => {
            refs.forEach(({ ref }) => ref.off('value'))
        }
    }, [])


    const formatPrice = useCallback(
        /** @param {number} price */
        price => {
            if (price === undefined || price === null) return ''
            if (price >= 1000) return `${(price / 1000).toLocaleString('id-ID')}rb`
            return price.toLocaleString('id-ID')
        }, [])

    const renderItem = useCallback(
        /** @param {{item: {id: string, commodity: string, title: string, image: any}}} param */
        ({ item }) => {
            if (item.id === 'TAIL')
                return <View style={{ width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: '#56A4EB', alignItems: 'center', justifyContent: 'center', borderRadius: 16 }}>
                    <TouchableOpacity style={{
                        width: '90%', height: '80%', backgroundColor: '#56A4EB', alignItems: 'center', justifyContent: 'center', borderRadius: 16
                    }} onPress={() => parentNav.navigate("AllCommodity")}>
                        <Text style={{ color: '#fff', fontWeight: '600', fontSize: 18 }}>Lihat Semua Komoditas</Text>
                    </TouchableOpacity>
                </View>

            const data = prices[item.commodity]
            if (!data) return null

            const { currentPrice, trend } = data

            return <View style={styles.card}>
                <Image source={item.image} style={styles.image} />
                <View style={styles.info}>
                    <View style={styles.labelBlue}>
                        <Text style={styles.labelText}>{item.title}</Text>
                    </View>

                    <View style={{ flex: 1 }} />

                    <View style={styles.priceRow}>
                        <Text style={styles.price}>Rp {formatPrice(currentPrice)}</Text>
                        {trend === 'up' && <Image source={IMGUptrend} style={styles.uptrenIcon} />}
                        {trend === 'down' && <Image source={IMGDowntrend} style={styles.uptrenIcon} />}
                    </View>

                    <View style={{ flex: 1 }} />

                    <TouchableOpacity
                        style={styles.button}
                        onPress={() => parentNav.navigate('CommodityDetail', { commodity: item.id })}
                    >
                        <Text style={styles.buttonText}>Lihat Detail</Text>
                    </TouchableOpacity>
                </View>
            </View>
        }, [prices, parentNav, formatPrice])

    return (
        <View style={styles.container}>
            <FlatList
                data={commodityList}
                renderItem={renderItem}
                keyExtractor={item => item.commodity.toString()}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.listContainer}
                snapToInterval={CARD_WIDTH + 20}
                decelerationRate="fast"
            />
            {/* <TouchableOpacity style={styles.allCommoditiesButton} onPress={() => parentNav.navigate("AllCommodity")}>
                <Text style={styles.allCommoditiesButtonText}>Lihat Semua Komoditas</Text>
            </TouchableOpacity> */}
        </View>
    )
}

const styles = StyleSheet.create({
    container: { paddingBottom: 5 },
    listContainer: { paddingHorizontal: 12, paddingVertical: 8 },
    card: {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        backgroundColor: '#fff',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#d0e9f0',
        marginRight: 15,
        flexDirection: 'row',
        padding: 8,
        position: 'relative',
        shadowColor: '#a8d5e2',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 3,
        overflow: 'hidden',
    },
    image: { width: 100, height: '100%', resizeMode: 'contain' },
    info: { flex: 1, paddingVertical: 8, },
    labelBlue: {
        backgroundColor: '#054783',
        borderRadius: 8,
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 2,
    },
    labelText: { color: '#fff', fontWeight: 'bold', fontSize: 12 },
    price: { fontSize: 28, fontWeight: 'bold', color: '#212529' },
    priceRow: { flexDirection: 'row', alignItems: 'center' },
    uptrenIcon: { width: 28, height: 28, marginLeft: 9, resizeMode: 'contain' },
    button: {
        alignSelf: 'flex-end',
        backgroundColor: '#56A4EB',
        borderRadius: 6,
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    buttonText: { color: '#fff', fontWeight: '600', fontSize: 12 },
    allCommoditiesButton: {
        backgroundColor: '#56A4EB',
        borderRadius: 12,
        paddingVertical: 12,
        marginHorizontal: 12,
        marginTop: 10,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000000',
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 4,
        shadowRadius: 8,
        elevation: 6,
    },
    allCommoditiesButtonText: { color: '#fff', fontWeight: 'medium', fontSize: 16, fontFamily: 'Inter' },
})

export default RealTimeWidget
