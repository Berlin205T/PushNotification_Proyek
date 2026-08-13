// @ts-check
/* eslint-disable no-unused-vars */
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Tts from 'react-native-tts';
import { IcXSmall } from '../assets';
import TtsSnackbarButton from '../components/atoms/TtsButtonSnack';

/** 
 * @typedef {{
 *   showSnackbar: (msg: string) => void,
 *   hideSnackbar: () => void,
 *   cleanArticle: string,
 *   setCleanArticle: React.Dispatch<React.SetStateAction<string>>
 *   visible: boolean,
 *   setVisible: React.Dispatch<React.SetStateAction<boolean>>,
 *   setId: React.Dispatch<React.SetStateAction<number | undefined>>,
 * }} SnackbarContextValues
 */

const SnackbarContext = createContext(/** @type {SnackbarContextValues} */({
  showSnackbar: _ => console.log('[SnackbarContext] context not initialized! no handling!'),
  hideSnackbar: () => console.log('[SnackbarContext] context not initialized! no handling!'),
  cleanArticle: '',
  setCleanArticle: _ => console.log('[SnackbarContext] context not initialized! no handling!'),
  visible: false,
  setVisible: _ => console.log('[SnackbarContext] context not initialized! no handling!'),
  setId: _ => console.log('[SnackbarContext] context not initialized! no handling!')
}));
export const useSnackbar = () => useContext(SnackbarContext);

/** @param {{children: React.ReactNode}} Props */
export const SnackbarProvider = ({ children }) => {
  const [id, setId] = useState(/** @type {number | undefined} */(undefined));
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [cleanArticle, setCleanArticle] = useState(''); //State clean article
  const { current: opacity } = useRef(new Animated.Value(0.0));

  console.log('[SnackbarContext] running!', { id, visible, message, cleanArticle, opacity })

  /** @param {string} msg */
  const showSnackbar = (msg) => {
    setMessage(msg);
    setVisible(true);
  };

  const hideSnackbar = () => {
    animateHide();
    Tts.stop();
  };

  const animateShow = () => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true
    }).start(({ finished }) => {
      if (!finished)
        return;

      //do anything u need to do after the show animation is completed
    })
  }

  const animateHide = () => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 100,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished)
        return;

      setVisible(false);
    })
  }

  useEffect(() => {
    if (!visible)
      return;

    animateShow();
  }, [animateShow, visible])

  return (
    <SnackbarContext.Provider value={{
      showSnackbar,
      hideSnackbar,
      cleanArticle,
      setCleanArticle,
      visible,
      setVisible,
      setId,
    }}>

      {children}

      { visible &&
        <View style={styles.snackbarContainer}>
          <Animated.View style={[styles.snackbarCard, { opacity: opacity, transform: [{ scale: opacity }] }]}>
            <Text style={styles.title} numberOfLines={3} ellipsizeMode="tail">
              {message.length > 30 ? `${message.substring(0, 30)}...` : message}
            </Text>

            <TtsSnackbarButton id={id} />
            <TouchableOpacity style={styles.closeButton} onPress={hideSnackbar}>
              <IcXSmall />
            </TouchableOpacity>
          </Animated.View>
        </View>
      }

    </SnackbarContext.Provider>
  );
};

const styles = StyleSheet.create({
  snackbarContainer: {
    position: 'absolute',
    bottom: 125,
    width: '100%',
    alignItems: 'center',
  },
  snackbarCard: {
    backgroundColor: 'white',
    borderRadius: 6,
    elevation: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    color: 'black',
    fontSize: 10,
    maxWidth: 167,
    marginHorizontal: 15,
    marginVertical: 15,
  },
  closeButton: {
    marginLeft: 5,
    //widen the touchable area a bit for usability
    paddingHorizontal: 5,
    paddingVertical: 5
  }
});

export default SnackbarProvider;
