// @ts-check
import React, { useContext, useEffect } from 'react'
import { Image, Platform, SafeAreaView, StyleSheet } from 'react-native'
import { ActivityIndicator } from 'react-native-paper'
import { IMGGlow, IMGGlowBR, IMGMetaLogo, theme } from '../../assets'
import { AuthContext } from '../../context/AuthContext'
/** @typedef {import('../../routes').RoutesParam} RoutesParam */

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'Splash'>} Param */
const Splash = ({ navigation }) => {
  const { user } = useContext(AuthContext)

  useEffect(() => {
    const timeoutId = setTimeout(
      () => navigation.replace(user ? 'HomeTab' : Platform.OS !== 'android' ? 'RegionIos' : 'Onboarding'),
      1000
    )

    return () => clearTimeout(timeoutId)
  }, [user])

  return (
    <SafeAreaView style={styles.container}>
      <Image source={IMGMetaLogo} style={styles.logo} />

      <Image source={IMGGlow} style={styles.topRightGlow} />
      <Image source={IMGGlow} style={styles.topRightGlow} />
      <Image source={IMGGlow} style={styles.topRightGlow} />
      <Image source={IMGGlowBR} style={styles.bottomRightGlow} />
      <Image source={IMGGlowBR} style={styles.bottomRightGlow} />
      <Image source={IMGGlowBR} style={styles.bottomRightGlow} />

      <ActivityIndicator
        style={styles.indicator}
        size="small"
        color="#29458e"
      />
    </SafeAreaView>
  )
}

export default Splash

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.darkBright,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  logo: {
    height: 220,
    resizeMode: 'contain',
  },
  topRightGlow: {
    position: 'absolute',
    top: -250,
    right: 0,
    height: '100%',
    width: '100%',
  },
  bottomRightGlow: {
    position: 'absolute',
    bottom: -220,
    left: 0,
    width: '100%',
    height: '100%',
  },
  indicator: {
    marginTop: 80,
  },
})
