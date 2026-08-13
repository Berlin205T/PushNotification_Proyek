// @ts-check

import { Dimensions, FlatList, Image, Text, TouchableOpacity, View } from "react-native"
import { theme } from "../../../../assets"
import { Linking } from "react-native"
import { useEffect, useRef, useState } from "react"

/**
 * @param {{
 *  adsBanner: {[key: string]: {
 *      active: boolean,
 *      imageUrl: string,
 *      onPressUrl: string,
 *  }},
 *  carouselSpeed?: number,
 * }} Props 
 */
const BannerAds = ({ adsBanner, carouselSpeed }) => {
    //transform it from string key based objects to array with ids attached
    const ads = Object.keys(adsBanner).map(el => ({ id: el, ...adsBanner[el] })).filter(ad => ad.active)

    /** @type {React.RefObject<FlatList>} */
    const ref = useRef(null)
    const [currentIndex, setCurrentIndex] = useState(0)

    useEffect(() => {
        const intervalId = setInterval(() => {
            if (!ref.current)
                return

            if (ads.length < 1)
                return

            const nextIdx = (currentIndex + 1) % ads.length

            ref.current.scrollToIndex({
                index: nextIdx,
                animated: true,
            })

            setCurrentIndex(nextIdx)
        }, carouselSpeed || 2000)

        return () => {
            clearInterval(intervalId)
        }
    }, [currentIndex, ads.length])

    return (<>
        <Text style={{
            fontSize: 24,
            color: theme.colors.MPGrey2,
            fontWeight: '700',
            marginLeft: 14,
            marginBottom: 15,
        }}>Warbiasa League</Text>
        <View style={{ height: 244 }}>
            <FlatList
                ref={ref}
                data={ads}
                horizontal
                renderItem={({ item: ad }) => <TouchableOpacity style={{
                    flex: 1,
                    width: Dimensions.get('window').width,
                    flexDirection: 'column',
                    alignItems: 'center',
                }} onPress={() => Linking.openURL(ad.onPressUrl)}>
                    <View style={{aspectRatio: 1.652, borderRadius: 15, overflow: 'hidden'}}>
                        <Image source={{ uri: ad.imageUrl }} style={{
                            width: '100%',
                            height: '100%',
                            resizeMode: 'contain',
                        }} />
                    </View>
                </TouchableOpacity>}
                keyExtractor={ad => ad.id}
                bounces={false}
                pagingEnabled
            />
        </View>
        {/* {ads.length > 0 && ads.map(ad =>
            <TouchableOpacity key={ad.id} style={{
                height: 244,
                marginHorizontal: 15,
                borderRadius: 8,
                overflow: "hidden"
            }} onPress={() => Linking.openURL(ad.onPressUrl)}>
                <Image source={{ uri: ad.imageUrl }} style={{
                    width: '100%',
                    height: '100%',
                    resizeMode: 'cover'
                }} />
            </TouchableOpacity>
        )} */}
    </>)
}

export default BannerAds