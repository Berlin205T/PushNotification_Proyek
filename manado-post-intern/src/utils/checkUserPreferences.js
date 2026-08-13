// @ts-check
import database from '@react-native-firebase/database'

/**
 * @typedef {{
 * channel: Array<{
 *  alias: string,
 *  description: string,
 *  id: number,
 *  keyword: string,
 *  name: string,
 *  title: string,
 * }>,
 * region: Array<{
 *  alias: string,
 *  description: string,
 *  icon_url: number,
 *  id: number,
 *  keyword: string,
 *  name: string,
 *  title: string,
 * }>,
 * }} MPUserPreferences
 */

/**
 * @param {import('../context/AuthContext').MpUser} mpUser
 * @returns {Promise<MPUserPreferences>}
 */
export const checkUserPreferences = mpUser => new Promise(async (resolve, reject) => {
  const userRef = database().ref(`/users/${mpUser.uid}`)

  try {

    await userRef.once('value', snapshot => {
      if (!snapshot.child('preferences').exists())
        return reject(new Error('User preferences not found'))

      /** @type {MPUserPreferences} */
      const preferences = snapshot.child('preferences').val()
      // console.log('[utils/checkUserPreferences] preferences:', preferences)

      resolve(preferences)
    })

  } catch (error) {
    if (!(error instanceof Error)) {
      console.error('[utils/checkUserPreferences] unknown error:', error)
      return reject(new Error(`unknown error: ${String(error)}`))
    }

    console.error('[utils/checkUserPreferences] error:', error.message, '\n\nstack: ', error.stack)
    return reject(new Error(`error: ${error.message}\n\nstack: ${error.stack}`))
  }
})
