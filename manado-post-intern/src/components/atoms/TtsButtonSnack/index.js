/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect } from 'react'
import { TouchableOpacity, StyleSheet, View, ActivityIndicator } from 'react-native'
import Tts from 'react-native-tts'
import { IcTtsPlay, IcTtsStop } from '../../../assets'
import { useSnackbar } from '../../../context/SnackbarContext'
import { useDispatch, useSelector } from 'react-redux'
import { setPlaying, setLoading } from '../../../redux/ttsSlice'

const TtsSnackbarButton = ({ id }) => {
  const dispatch = useDispatch()
  const isPlaying = useSelector(state => state.tts.isPlayingMap[id] || false)
  const isLoading = useSelector(state => state.tts.isLoadingMap[id] || false)
  const [ttsReady, setTtsReady] = useState(false)
  const { cleanArticle } = useSnackbar()

  useEffect(() => {
    console.log('[TtsSnackbarButton] component mounted! running init!')

    // Check TTS initialization status
    Tts.getInitStatus()
      .then(() => {
        setTtsReady(true)
        Tts.setDefaultLanguage('id-ID') // Pastikan bahasa diatur ke Indonesia
        console.log('[TtsSnackbarButton] TTS: init complete, tts is ready!')
      })
      .catch(error => {
        console.error('[TtsSnackbarButton] TTS: init failed! error:', error)
        setTtsReady(false)
      })

    const handleTtsStart = () => {
      dispatch(setLoading({ id, value: false }))
      dispatch(setPlaying({ id, value: true }))
    }

    const handleTtsFinish = () => {
      dispatch(setPlaying({ id, value: false }))
    }

    const handleTtsCancel = () => {
      dispatch(setLoading({ id, value: false }))
      dispatch(setPlaying({ id, value: false }))
    }

    // Add event listeners for TTS events
    Tts.addEventListener('tts-start', handleTtsStart)
    Tts.addEventListener('tts-finish', handleTtsFinish)
    Tts.addEventListener('tts-cancel', handleTtsCancel)

    return () => {
      // Cleanup event listeners
      Tts.removeAllListeners('tts-start')
      Tts.removeAllListeners('tts-finish')
      Tts.removeAllListeners('tts-cancel')
    }
  }, [isPlaying])

  const handleTtsPress = () => {
    console.log('[TtsSnackbarButton] handleTtsPress: running!')

    if (!ttsReady) {
      console.error('[TtsSnackbarButton] handleTtsPress: tts is not ready!')
      return
    }

    if (cleanArticle) {
      if (isPlaying) {
        console.log('[TtsSnackbarButton] handleTtsPress: stopped currently playing tts.')
        Tts.stop()
        dispatch(setPlaying({ id, value: false }))
      } else {
        console.log('[TtsSnackbarButton] handleTtsPress: start playing tts')
        dispatch(setLoading({ id, value: true }))
        Tts.speak(cleanArticle)
      }
    } else {
      console.error('[TtsSnackbarButton] handleTtsPress: no content to play')
    }
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={handleTtsPress}>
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
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
})

export default TtsSnackbarButton
