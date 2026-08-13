// @ts-check

/* eslint-disable react-native/no-inline-styles */
/* eslint-disable no-unused-vars */
import React, { useContext, useEffect, useRef, useState } from 'react'
import { Animated, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { IMGOnboarding1, IMGOnboarding2, IMGOnboarding3, IMGOnboarding4, theme } from '../../assets'
import { Gap } from '../../components'
import SocialSignIn from '../Authentication/components/SocialSignIn'
import Page from './components/Page'
import { AuthContext } from '../../context/AuthContext'
import { CommonActions } from '@react-navigation/native'
import { generateRandomAlphanumeric } from '../../utils'
import { SafeAreaView } from 'react-native-safe-area-context'
/** @typedef {import("../../routes").RoutesParam} RoutesParam */

const data = [
  {
    id: 0,
    title: '3D PAPER',
    subText:
      'Nikmati pengalaman baca majalah dan koran dari smartphone anda dan dapatkan undian berhadiah.',
    image: IMGOnboarding2,
  },
  {
    id: 1,
    title: 'TRENDING',
    subText: 'Menampilkan berita yang sedang trending saat ini semakin mudah.',
    image: IMGOnboarding1,
  },
  {
    id: 2,
    title: 'META',
    subText:
      'Saat ini anda dapat mengunjungi lokasi virtual di sulawesi utara dari rumah anda.',
    image: IMGOnboarding3,
  },
  {
    id: 3,
    title: 'IKLAN BARIS',
    subText:
      'Lagi cari Kendaraan, Rumah, Lowongan Pekerjaan atau apapun keperluaanmu',
    image: IMGOnboarding4,
  },
]

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'Onboarding'>} Param */
const Onboarding = ({ navigation }) => {
  const { user } = useContext(AuthContext)
  const [currentIndex, setCurrentIndex] = useState(0)
  const scrollX = useRef(new Animated.Value(0)).current

  const slidesRef = useRef(null)

  const viewableItemsChanged = useRef(
    /**
     * @param {{
     *  viewableItems: import('react-native').ViewToken<{
     *      id: number,
     *      title: string,
     *      subText: string,
     *      image: any,
     *  }>[],
     *  changed: import('react-native').ViewToken<{
     *      id: number,
     *      title: string,
     *      subText: string,
     *      image: any,
     *  }>[],
     * }} param0 
     */
    ({ viewableItems }) => setCurrentIndex(viewableItems[0]?.index ?? 0)
  ).current

  useEffect(() => {
    if (!user)
      return

    navigation.dispatch(state =>
      CommonActions.reset({ ...state, routes: [{ key: `HomeTab-${generateRandomAlphanumeric(10)}`, name: 'HomeTab' }], index: 0 })
    )
  }, [user])

  return <View style={styles.container}>
    <View style={styles.flatListContainer}>
      <Animated.FlatList
        data={data}
        horizontal
        renderItem={({ item }) => <Page item={item} />}
        showsHorizontalScrollIndicator={false}
        keyExtractor={item => String(item.id)}
        bounces={false}
        pagingEnabled
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={32}
        onViewableItemsChanged={viewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        ref={slidesRef}
      />
    </View>

    <View style={styles.paginationContainer}>
      <View style={styles.dotContainer}>
        {data.map((dot, i) => (
          <View
            style={[styles.dot, i === currentIndex && styles.activeDot]}
            key={i}
          />
        ))}
      </View>

      <View style={{ height: 40, }} />

      <Text style={{ marginBottom: 5, textAlign: 'center', color: 'white' }}>
        Masuk untuk membaca lebih banyak{'\n'}serta mengakses fitur-fitur diatas
      </Text>

      <SocialSignIn type={'google'} />
      <Gap height={75} />
    </View>
  </View>
}

export default Onboarding

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.primary,
    width: '100%',
    height: '100%',
    // justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'column',
  },
  flatListContainer: {
    // height: 200,
    flex: 1,
  },
  paginationContainer: {
    width: 269,
    // flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  dotContainer: {
    flexDirection: 'row',
    gap: 26,
  },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 20,
    backgroundColor: theme.colors.white,
    // marginRight: 32,
  },
  activeDot: {
    backgroundColor: theme.colors.skyBlue2,
  },
  skipButton: {
    backgroundColor: theme.colors.skyBlue2,
    width: 92,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    marginTop: 20,
  },
  skipLabel: {
    fontFamily: theme.fonts.inter.medium,
    fontSize: 16,
    color: theme.colors.primary,
  },
})
