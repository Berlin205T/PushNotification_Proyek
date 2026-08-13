// @ts-check

import React from 'react'
import { Animated, Easing, Image, Pressable, StyleSheet, View } from 'react-native'
import { theme } from '../../../../../../assets'
import { TextInter } from '../../../../../../components'

/** @typedef {import('../../../../../../systems/news/infra/adapters').MpArticle} MpArticle */

const DELAY_MS = 200

/**
 * @param {{ 
 *   item: { news: MpArticle, icon: any, region: string },
 *   openArticle: (id: string) => void
 * }} props
 */
const Card = ({ item, openArticle }) => {
  const anim = React.useRef(new Animated.Value(0)).current
  const isNavigating = React.useRef(false)
  const timeoutHandle = React.useRef(/** @type {NodeJS.Timeout | null} */(null))

  const handlePress = () => {
    if (isNavigating.current)
      return;

    isNavigating.current = true

    Animated.sequence([
      Animated.timing(anim, {
        toValue: 1,
        duration: DELAY_MS * 0.3,
        useNativeDriver: true,
        easing: Easing.out(Easing.quad)
      }),
      Animated.timing(anim, {
        toValue: 0,
        duration: DELAY_MS * 0.7,
        useNativeDriver: true
      }),
    ]).start(e => {
      if (!e.finished)
        return;

      //NOTE:
      //we delay the reset of isNavigating back to false here because the 
      //navigation logic itself might take a while to switch the screen and 
      //the user could have double-pressed the card which could potentially 
      //be really nasty (double navigation? idk how the nav library would 
      //handle that)
      //
      //and thus we delay the reset of isNavigating back to false here to 
      //allow the navigation to settle down first before allowing the card to 
      //be pressed again. we do still want it to be pressable again and not
      //wait until the card is unmounted below because the nav library we're
      //using might still keep the screen where this card is mounted in the
      //background and thus never triggering the unmount below. hence this
      //is a compromise to handle the double tap issue.
      //
      //the 1 sec (1000ms) timeout delay before interactivy is arbitrary, if user
      //goes to the screen and goes back within 1 sec, then it is INTENTIONAL
      //DESIGN that the card button won't be pressable again before 1 second is
      //up. the bigger question here is what is the USER doing if he goes to
      //the screen and goes back within 1 sec? that's suspicious, more akin to
      //a bot than a human. so i guess this is also a somewhat anti-bot measure.
      // - timo
      //
      timeoutHandle.current = setTimeout(() => isNavigating.current = false, 1000)
      openArticle(item.news.id)
    })
  }

  React.useEffect(() => {
    //runs when component unmounted, just in case
    return () => {
      isNavigating.current = false

      !!timeoutHandle.current && clearTimeout(timeoutHandle.current)
      timeoutHandle.current = null

      anim.setValue(0)
      anim.stopAnimation()
    }
  }, [])

  return <View style={styles.container}>
    <Pressable onPress={handlePress} style={styles.pressable}>
      <Animated.View style={[styles.imageContainer, {
        opacity: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] }),
        transform: [{
          scale: anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] })
        }]
      }]}>
        <Image source={{ uri: item.news.thumbnailUrl }} style={styles.image} />
      </Animated.View>

      {item?.icon && <View style={styles.iconWrapper}>
        <View style={styles.iconContainer}>
          <Image source={item.icon} style={styles.icon} />
        </View>
      </View> || <View style={styles.iconDummy} />}

      <TextInter style={styles.regionText}>{item.region}</TextInter>
    </Pressable>
  </View>
}

export default Card

const styles = StyleSheet.create({
  container: {
    height: 195,
    width: 108,
  },
  pressable: {
    flex: 1,
  },
  imageContainer: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 10,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  iconWrapper: {
    alignItems: 'center',
  },
  iconContainer: {
    marginTop: -20,
    padding: 5,
    backgroundColor: 'white',
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.36,
    shadowRadius: 6.68,
    elevation: 11,
  },
  icon: {
    width: 20,
    height: 20,
    resizeMode: 'contain',
  },
  //icon dummy styling to keep the sizing and spacing of other elements correct
  //if the icon isn't available, the width is calculated from:
  //  Image.width (20) + padding left (5) + padding right (5) = 30
  //the height is calculated from:
  //  Image.height (20) + padding top (5) + padding bottom (5) = 30
  iconDummy: {
    marginTop: -20,
    width: 30,
    height: 30,
  },
  regionText: {
    fontFamily: theme.fonts.inter.medium,
    fontSize: 11,
    color: theme.colors.storyTextGray,
    textAlign: 'center',
  },
});