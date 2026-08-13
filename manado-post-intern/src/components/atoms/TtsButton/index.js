// @ts-check
/* eslint-disable react-hooks/exhaustive-deps */
import NetInfo from '@react-native-community/netinfo'
import React, { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native'
import Tts from 'react-native-tts'
import { useDispatch, useSelector } from 'react-redux'
import { IcTtsPlay, IcTtsStop } from '../../../assets'
import { useErrorNotification } from '../../../context/ErrorNotificationContext'
import { useSnackbar } from '../../../context/SnackbarContext'
import { resetAllTtsExcept, setLoading, setPlaying } from '../../../redux/ttsSlice'

/**
 * @param {{
 *  id?: number,
 *  onPress: () => void,
 *  getContent: (articleId: number) => Promise<string?>,
 * }} Param
 */
const TTSButton = ({ id, onPress, getContent }) => {
  const [isConnected, setIsConnected] = useState(/** @type {boolean | null} */(true))
  const dispatch = useDispatch()
  const isPlaying = useSelector((/** @type {any} */ state) => id ? state.tts.isPlayingMap[id] || false : false) // Get playing state for the specific button
  const isLoading = useSelector((/** @type {any} */ state) => id ? state.tts.isLoadingMap[id] || false : false) // Get loading state for the specific button
  const [ttsReady, setTtsReady] = useState(false) // State to check if TTS is initialized
  const { hideSnackbar, setCleanArticle, visible, setId } = useSnackbar() // Menggunakan fungsi showSnackbar dari context
  const { showError } = useErrorNotification()

  useEffect(() => {
    // console.log('[TTSButton] visible state changed: ', visible)
    if (visible) {
      // setIsPlaying(true)
      //console.log('berubah menjadi icon stop')
    } else {
      // setIsPlayingButton(false)
      dispatch(setPlaying({ id, value: false }))
      // dispatch(setPlaying(!isPlaying))
      //console.log('kembali menjadi icon play')
    }
  }, [visible])

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected)

      if (!state.isConnected && isPlaying) {
        Tts.stop()
        showError('Koneksi internet terputus, fitur TTS dihentikan.')
      }
    })

    return () => unsubscribe()
  }, [isPlaying])

  useEffect(() => {
    Tts.getInitStatus()
      .then(() => {
        setTtsReady(true)
        // console.log('[TTSButton] TTS: init complete, tts is ready!')
      })
      .catch(error => {
        console.error('[TTSButton] TTS: init failed! error:', error)
        setTtsReady(false)
      })

    Tts.addEventListener('tts-start', () => {
      dispatch(setLoading({ id, value: false }))
      dispatch(setPlaying({ id, value: true }))
      console.log('[TTSButton] TTS: event: tts started!')
    })
    Tts.addEventListener('tts-finish', () => {
      dispatch(setPlaying({ id, value: false }))
      console.log('[TTSButton] TTS: event: tts completed!')
    })
    Tts.addEventListener('tts-cancel', () => {
      dispatch(setPlaying({ id, value: false }))
      dispatch(setLoading({ id, value: false }))
      console.log('[TTSButton] TTS: event: tts cancelled!')
    })

    return () => {
      Tts.removeAllListeners('tts-start')
      Tts.removeAllListeners('tts-finish')
      Tts.removeAllListeners('tts-cancel')
    }
  }, [isPlaying])

  const handlePress = async () => {
    if (!isConnected) {
      console.error('[TTSButton] handlePress: no internet connection, aborting!')
      showError('Oops! Sepertinya kamu tidak terhubung ke internet.')
      return
    }

    if (!ttsReady) {
      console.warn('[TTSButton] handlePress: tts is not ready, aborting!')
      return
    }
    dispatch(resetAllTtsExcept(id))
    console.log('[TTSButton] handlePress: reset id')

    if (isPlaying) {
      console.log('[TTSButton] handlePress: stopping current tts!')
      Tts.stop()
      hideSnackbar()
      // dispatch(setPlaying({id, value: false})) // Mark this button as not playing
      // dispatch(setLoading({id, value: false})) // Reset loading state
      return // Exit the function
    }

    if (!id)
      return

    const content = await getContent(id)

    if (content) {
      const cleanContent = content
        .replace(/<\/?[^>]+(>|$)/g, '')
        .toLowerCase()
        .replace(/manadopost\.id/gi, '')
        .replace(/[^a-zA-Z0-9.,!? /\\]/g, '')
        .replace(/(\r\n|\n|\r)/g, '')

      setId(id)
      setCleanArticle(cleanContent)

      // Set loading state for the new TTS
      dispatch(setLoading({ id, value: true }))

      try {
        await Tts.setDefaultLanguage('id-ID')
        Tts.stop()
        Tts.speak(cleanContent) // Speak the new content
        dispatch(setPlaying({ id, value: true }))
        console.log(`[TTSButton] handlePress: sent id (${id}) to setPlaying dispatch!`)
      } catch (error) {
        console.error('[TTSButton] handlePress: error when sending to dispatch:',
          !(error instanceof Error) ? String(error) : (error.message, '\n\nstacktrace:', error.stack))
      }
    }

    onPress?.()
  }
  return (
    <View>
      <TouchableOpacity
        onPress={handlePress}
        style={styles.button}
        disabled={isLoading}>
        {isLoading ? (
          <ActivityIndicator size="small" color="#0000ff" />
        ) : isPlaying ? (
          <IcTtsStop width={24} height={24} />
        ) : (
          <IcTtsPlay width={24} height={24} />
        )}
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
  },
})

export default TTSButton
