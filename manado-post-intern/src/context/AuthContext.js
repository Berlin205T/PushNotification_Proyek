// @ts-check
import auth from '@react-native-firebase/auth'
import database from '@react-native-firebase/database'
import moment from 'moment/moment'
import React, { createContext, useCallback, useEffect, useState } from 'react'
import { getDelta } from '../utils'

/** @typedef {import ('@react-native-firebase/auth').FirebaseAuthTypes.User} FirebaseUser */
/** @typedef {import('../utils/checkUserPreferences').MPUserPreferences} MPUserPreferences */
/** 
 * @typedef {{
 *  email: string,
 *  fullName: string,
 *  ktpUri: string,
 *  phoneNumber: string,
 *  photo: string,
 *  preferences?: MPUserPreferences,
 *  subscription: {
 *    expireDate: string,
 *    isExpired: boolean,
 *    orderId: string,
 *    productId: string,
 *    purchaseDate: string,
 *  },
 *  token: string,
 *  uid: string,
 *  status?: string,
 * }} MpUser
*/

/**
 * @typedef {{
 *  user: FirebaseUser | null,
 *  mpUser: MpUser | null,
 *  dangerouslySetMpUser: ((updatedMpUser: any, reason: string) => void) | null
 * }} AuthContextPayload
 */

/** @type {ReturnType<typeof createContext<AuthContextPayload>>} */
export const AuthContext = createContext({
  user: /** @type {FirebaseUser | null} */ (null),
  mpUser: /** @type {MpUser | null} */ (null),
  dangerouslySetMpUser: /** @type {((updatedMpUser: any, reason: string) => void) | null} */ (null),
})

/** @param {{children: React.ReactNode}} param */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(/** @type {FirebaseUser | null} */(null))
  const [mpUser, setMpUser] = useState(/** @type {MpUser | null} */(null))

  const dangerouslySetMpUser = useCallback(
    /** 
     * @param {any} updatedMpUser 
     * @param {string} reason
     */
    (updatedMpUser, reason) => {
      if (mpUser === null) {
        if (__DEV__)
          console.warn(`[AuthContext] dangerouslySetMpUser: mpUser is null!`)
        return;
      }

      if (reason.trim().length < 1) {
        if (__DEV__)
          console.warn('[AuthContext] dangerouslySetMpUser: unable to trigger due to empty reason')
        return;
      }

      if (__DEV__)
        console.log('[AuthContext] dangerouslySetMpUser: triggered due to: ', reason, '\n\nnew data: ', updatedMpUser)

      const delta = getDelta(mpUser, updatedMpUser)
      const mergedMpUser = { ...mpUser, ...delta }

      setMpUser(mergedMpUser)
    }, [mpUser])

  useEffect(() => {
    console.log('[AuthContext] component mounted!')

    const unsubscribe = auth().onAuthStateChanged(user => {
      console.log('[AuthContext] onAuthStateChanged:', user)
      setUser(user)
    })

    return () => unsubscribe()
  }, [])

  useEffect(() => {
    console.log('[AuthContext] user state changed! new state data:', user)

    if (!user) {
      console.log('[AuthContext] user is null, do nothing')
      setMpUser(null)
      return
    }

    const ref = database().ref(`users/${user.uid}/`)

    ref.once('value', snapshot => {
      if (!snapshot.exists())
        return void console.log('[AuthContext] user data for', user.uid, 'does not exist')

      if (!snapshot.child('subscription').exists())
        return void console.log('[AuthContext] subscription data for', user.uid, 'does not exist!')

      const { purchaseDate, expireDate, status } = snapshot.child('subscription').val()
      const isExpired = !moment().isBetween(purchaseDate, expireDate)

      if (isExpired)
        database().ref(`users/${user.uid}/subscription`).update({ isExpired })

      setMpUser(snapshot.val())
    })
  }, [user])

  return <AuthContext.Provider value={{ user, mpUser, dangerouslySetMpUser }}>
    {children}
  </AuthContext.Provider>
}
