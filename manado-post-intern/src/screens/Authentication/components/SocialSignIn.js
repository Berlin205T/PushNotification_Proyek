// @ts-check
import AsyncStorage from '@react-native-async-storage/async-storage'
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth'
import database from '@react-native-firebase/database'
import messaging from '@react-native-firebase/messaging'
import { GoogleSignin } from '@react-native-google-signin/google-signin'
import moment from 'moment'
import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { IcApple, IcFacebook, IcGoogle, theme } from '../../../assets'

/** @param {{type: string}} Props */
const SocialSignIn = ({ type }) => {
  const handleGoogleSignIn = async () => {
    try {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
      const { idToken } = await GoogleSignin.signIn()

      const googleCredential = auth.GoogleAuthProvider.credential(idToken)
      const { user } = await auth().signInWithCredential(googleCredential)

      await handleSaveUser(user)
      await AsyncStorage.setItem('isLoggedIn', 'true')
    } catch (err) {
      if (!(err instanceof Error))
        return console.error('[Authentication/SocialSignIn/handleGoogleSignIn] unknown error!:', String(err))

      console.error('[Authentication/SocialSignIn/handleGoogleSignIn] error! message:', err.message,
        '\nstacktrace:', err.stack, err);
    }
  }

  /** @param {FirebaseAuthTypes.User} user */
  const handleSaveUser = async user => {
    const userRef = database().ref('/users/')
    try {
      await messaging().requestPermission()
      const userToken = await messaging().getToken()

      // news user payload
      const newUser = {
        uid: user.uid,
        fullName: user.displayName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        photo: user.photoURL,
        token: userToken,
        subscription: {
          isExpired: false,
          orderId: '',
          productId: '1_bulan_percobaan',
          purchaseDate: moment().format(),
          expireDate: moment().add(1, 'month').format(),
        },
        status: 'active',
      }

      await userRef
        .orderByChild('uid')
        .equalTo(newUser.uid)
        .once('value', async snapshot => {
          if (!snapshot.exists()) {
            //new user
            console.log('[Authentication/SocialSignIn/handleSaveUser] new user!')
            return await database().ref(`/users/${newUser.uid}`).set(newUser)
          }

          //existing user
          /** @type {{[uid: string]: import('../../../context/AuthContext').MpUser}}*/
          const value = snapshot.val();
          const existingUsr = Object.values(value)[0]

          if (existingUsr.status && existingUsr.status === 'deleted') {
            //user had registered but deactivated their account
            console.log('[Authentication/SocialSignIn/handleSaveUser] from the grave!')
            return await database().ref(`/users/${newUser.uid}`).set(newUser)
          }

          //user had registered
          await database()
            .ref(`/users/${newUser.uid}`)
            .update({ token: newUser.token, status: 'active' })

          console.log('[Authentication/SocialSignIn/handleSaveUser] token updated!')
        })
    } catch (err) {
      if (!(err instanceof Error))
        return console.error('[Authentication/SocialSignIn/handleSaveUser] unknown error!:', String(err))

      console.error('[Authentication/SocialSignIn/handleSaveUser] error! message:', err.message,
        '\nstacktrace:', err.stack)
    }
  }

  switch (type) {
    case 'facebook':
      return (
        <Pressable style={[styles.container, styles.facebook]}>
          <View style={[styles.iconContainer, styles.iconFacebook]}>
            <IcFacebook />
          </View>
          <Text style={styles.label}>Facebook</Text>
        </Pressable>
      )
    case 'google':
      return (
        <Pressable
          onPress={handleGoogleSignIn}
          style={[styles.container, styles.google]}>
          <View style={[styles.iconContainer, styles.iconGoogle]}>
            <IcGoogle />
          </View>
          <Text style={styles.label}>Google</Text>
        </Pressable>
      )
    case 'apple':
      return (
        <Pressable style={[styles.container, styles.apple]}>
          <View style={[styles.iconContainer, styles.iconApple]}>
            <IcApple />
          </View>
          <Text style={styles.label}>Apple Id</Text>
        </Pressable>
      )
  }
  return (
    <Pressable style={styles.container}>
      <View style={styles.iconContainer}>
        <IcFacebook />
      </View>
      <Text style={styles.label}>Facebook</Text>
    </Pressable>
  )
}

export default SocialSignIn

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    flexDirection: 'row',
  },
  label: {
    color: theme.colors.white,
  },
  iconContainer: {
    position: 'absolute',
    left: 0,
    width: 36,
    height: 36,
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  facebook: {
    backgroundColor: '#0073DC',
  },
  iconFacebook: {
    backgroundColor: '#0649AD',
  },
  google: {
    backgroundColor: '#E96C6C',
  },
  iconGoogle: {
    backgroundColor: '#DE3030',
  },
  apple: {
    backgroundColor: '#383737',
  },
  iconApple: {
    backgroundColor: '#000000',
  },
})
