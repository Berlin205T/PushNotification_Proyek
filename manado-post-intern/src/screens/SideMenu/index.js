// @ts-check

import auth from '@react-native-firebase/auth'
import database from '@react-native-firebase/database'
import { GoogleSignin } from '@react-native-google-signin/google-signin'
import { CommonActions } from '@react-navigation/native'
import React, { useContext, useCallback, useState } from 'react'
import { Alert, Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { APP_VERSION } from '../../App'
import { IcAboutUs, IcAds, IcEdit, IcLogout, IcMarketplace, IcSubscription, IcTrash, IcWriteNews, IcChevronLeft, theme } from '../../assets'
import { Gap, TextInter, ChevroletBackButton } from '../../components'
import { AuthContext } from '../../context/AuthContext'
import { useSnackbar } from '../../context/SnackbarContext'
import { generateRandomAlphanumeric, screenHeightPercentage } from '../../utils'
import { SafeAreaView } from 'react-native-safe-area-context'
/** @typedef {import('../../routes').RoutesParam} RoutesParam */

/** @type {(...args: any[]) => void} */
const log = (...args) => { if (__DEV__) console.log('[SideMenu]', ...args) }
/** @type {(...args: any[]) => void} */
const logerr = (...args) => { if (__DEV__) console.error('[SideMenu]', ...args) }

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'SideMenu'>} Param */
const SideMenu = ({ navigation }) => {
  const { user, mpUser } = useContext(AuthContext)
  const { hideSnackbar } = useSnackbar()

  const handleLogout = async () => {
    try {
      hideSnackbar()
      // Sign out from Firebase Authentication
      await auth().signOut()

      // Revoke Google sign-in session to prompt account selection next time
      await GoogleSignin.revokeAccess()
      await GoogleSignin.signOut()

      navigation.dispatch(state =>
        CommonActions.reset({ ...state, routes: [{ key: `Splash-${generateRandomAlphanumeric(10)}`, name: 'Splash' }], index: 0 })
      )

      log('[SideMenu/handleLogout] User signed out successfully')
    } catch (err) {
      if (!(err instanceof Error))
        return logerr('[SideMenu/handleLogout] unknown error! error:', String(err))

      return logerr(
        '[SideMenu/handleLogout] error:', err.message,
        '\n\nstacktrace:', err.stack
      )
    }
  }

  const promptDelete = () => Alert.alert(
    'Hapus Akun?',
    'Akun anda akan dihapus.\nData-data anda diakun ini akan dihapus! ',
    [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: (/** @type {any} */_) => deleteAccount(),
      },
    ],
  )

  const deleteAccount = async () => {
    try {
      if (!user)
        return

      hideSnackbar()

      const userRef = database().ref(`/users/${user.uid}`)

      log('[SideMenu/handleLogout] targeting user id:', user.uid)

      await userRef.once('value', async snapshot => {
        if (!snapshot.exists())
          return log('[SideMenu/handleLogout] not found! id:', user.uid)

        /** @type {import('../../context/AuthContext').MpUser}*/
        const targetUsr = snapshot.val();

        log('[SideMenu/handleLogout] Deleting user:', targetUsr.uid)

        await database().ref(`/users/${targetUsr.uid}`).update({ status: 'deleted' })

        // Sign out from Firebase Authentication
        await auth().signOut()

        // Revoke Google sign-in session to prompt account selection next time
        await GoogleSignin.revokeAccess()
        await GoogleSignin.signOut()

        navigation.dispatch(state =>
          CommonActions.reset({
            ...state,
            index: 0,
            routes: [{
              key: `Splash-${generateRandomAlphanumeric(10)}`,
              name: 'Splash'
            }],
          })
        )

        log('[SideMenu/handleLogout] User deleted and signed out successfully')
      })
    } catch (err) {
      if (!(err instanceof Error))
        return logerr('[SideMenu/handleDelete] unknown error! error:', String(err))

      return logerr(
        '[SideMenu/handleDelete] error:', err.message,
        '\n\nstacktrace:', err.stack
      )
    }
  }

  const Header = mpUser ?
    <View style={styles.headerContainer}>
      <ChevroletBackButton />
      <Image style={styles.profileImage} source={{ uri: mpUser?.photo }} />

      <Gap width={16} />

      <View style={styles.headerTextContainer}>
        <View style={styles.userNameContainer}>
          <TextInter style={styles.name}>{mpUser?.fullName}</TextInter>
          <TextInter
            style={styles.email}
            adjustsFontSizeToFit={true}
            numberOfLines={1}>
            {mpUser?.email}
          </TextInter>
        </View>

        <Gap width={16} />

        <Pressable
          style={styles.editButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <IcEdit />
        </Pressable>
      </View>
    </View>
    :
    <View style={{
      borderWidth: 1,
      borderColor: theme.colors.errorRed,
      paddingHorizontal: 5,
      paddingVertical: 10,
      borderRadius: 10,
    }}>
      <TextInter>Login terlebih dahulu dengan Google</TextInter>
    </View>

  const Gateways = <View style={styles.sectionContainer}>
    {
      /** @type {[]} */
      [
        // {
        //   icon: <IcWriteNews />,
        //   styles: [styles.section, styles.bottomBorder],
        //   label: 'Tulis Berita',
        //   onPress: () => navigation.navigate(user ? 'WriteNews' : 'Onboarding')
        // },
        {
          icon: <IcSubscription />,
          styles: [styles.section],
          label: 'Berlangganan',
          onPress: () => navigation.navigate(user ? 'Subscription' : 'Onboarding')
        },
        // {
        //   icon: <IcMarketplace />,
        //   styles: [styles.section],
        //   label: 'Marketplace',
        //   onPress: () => navigation.navigate(user ? 'Marketplace' : 'Onboarding')
        // },
        // {
        //   icon: <IcAds />,
        //   styles: [styles.section, styles.bottomBorder],
        //   label: 'Pasang Iklan',
        //   onPress: () => navigation.navigate(user ? 'Ads' : 'Onboarding')
        // },
        {
          icon: <IcAboutUs />,
          styles: [styles.section, styles.bottomBorder],
          label: 'Tentang Kami',
          onPress: () => navigation.navigate('AboutUs')
        },
      ].map((el, idx) => <Pressable
        key={idx}
        style={el.styles}
        onPress={el.onPress}
      >
        {el.icon}
        <Gap width={10} />
        <TextInter style={styles.sectionLabel}>{el.label}</TextInter>
      </Pressable>)
    }

    {mpUser && <Pressable onPress={promptDelete} style={styles.section}>
      <IcTrash width={20} height={20} color='red' />
      <Gap width={10} />
      <TextInter style={[styles.sectionLabel, { color: 'red' }]}>Hapus Akun</TextInter>
    </Pressable>
    }

    {mpUser ? <Pressable onPress={handleLogout} style={styles.section}>
      <IcLogout />
      <Gap width={10} />
      <TextInter style={styles.sectionLabel}>Logout</TextInter>
    </Pressable>
      :
      // <SocialSignIn type={'google'} />
      <TouchableOpacity
        style={{ borderWidth: 2, borderRadius: 6, borderColor: '#043E73', marginTop: 15, alignItems: 'center' }}
        onPress={() => navigation.navigate('Onboarding')}
      >
        <Text style={{ color: '#043E73', margin: 5, marginVertical: 8, fontWeight: '600' }}>Login</Text>
      </TouchableOpacity>
    }
  </View>

  const Footer = <View style={styles.footerContainer}>
    <TextInter style={styles.footerText}>
      Copyright by Manado Post {new Date().getFullYear()}
    </TextInter>
    <TextInter style={styles.footerText}>V. {APP_VERSION}</TextInter>
  </View>

  return <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.white }}>
    <View style={styles.container}>
      {Header}

      <Gap height={16} />

      {Gateways}
      {Footer}
    </View>
  </SafeAreaView>
}

export default SideMenu

const styles = StyleSheet.create({
  container: {
    // backgroundColor: theme.colors.white,
    paddingHorizontal: 38,
    paddingTop: screenHeightPercentage('5%'),
    flex: 1,
  },
  // Style untuk header dengan back button
  none: {
    opacity: 0,
  },

  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.darkBright,
    paddingBottom: 16,
    width: '100%',
  },
  profileImage: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 100,
    width: '20%',
    aspectRatio: 1,
  },
  headerTextContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  userNameContainer: {
    flex: 1,
  },
  name: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 16,
    color: theme.colors.MPBlue0,
  },
  email: {
    fontSize: 12,
    color: theme.colors.grey1,
  },
  editButton: {
    borderRadius: 8,
    backgroundColor: theme.colors.MPGrey2,
    justifyContent: 'center',
    alignItems: 'center',
    width: '15%',
    aspectRatio: 1,
    // height: 32,
  },

  sectionContainer: {
    width: '60%',
    flex: 1,
  },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginVertical: 8,
  },
  sectionLabel: {
    fontSize: 14,
    fontFamily: theme.fonts.inter.medium,
    color: theme.colors.grey1,
  },
  bottomBorder: {
    borderBottomColor: theme.colors.darkBright,
    borderBottomWidth: 1,
    paddingBottom: 12,
  },

  footerContainer: {
    paddingTop: 8,
    paddingHorizontal: 4,
    borderTopColor: theme.colors.darkBright,
    borderTopWidth: 1,
    marginBottom: screenHeightPercentage('5%'),
  },
  footerText: {
    fontFamily: theme.fonts.inter.medium,
    fontSize: 14,
    color: theme.colors.grey1,
  },
})