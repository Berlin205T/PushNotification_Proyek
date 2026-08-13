// @ts-check
import React, { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import {
  IcShare,
  IcShareBig,
  IcWhatsapp,
  IcWhatsappBig,
  theme
} from '../../../assets'
import { share, whatsappShare } from '../../../utils/share'
import { Gap, TextInter } from '../../atoms'
/** @typedef {import('../../../systems/news/infra/adapters').MpArticle} MpArticle */

/**
 * @param {{
 *  type?: string,
 *  border?: boolean,
 *  item: MpArticle
 * }} Props 
 */
const Actions = ({ type = '', border = true, item }) => {
  const [containerWidth, setContainerWidth] = useState(/** @type {number | null} */(null))

  const checkSlimContainer = () => {
    if (!containerWidth)
      return false

    return containerWidth < 170
  }

  switch (type) {
    case 'big':
      return (
        <View style={[styles.container, border && styles.borderTop]}>
          <Pressable
            onPress={() => share(item?.title, item?.url)}
            style={styles.buttonContainer}>
            <IcShareBig />
            <Gap width={4} />
            <TextInter style={styles.labelBig}>Share</TextInter>
          </Pressable>
          <Pressable
            onPress={() => whatsappShare(item?.title, item?.url)}
            style={styles.buttonContainer}>
            <IcWhatsappBig />
            <Gap width={4} />
            <TextInter style={styles.labelBig}>WhatsApp</TextInter>
          </Pressable>
        </View>
      )
    default:
      return (
        <View
          style={[styles.container, border && styles.borderTop]}
          onLayout={event => {
            var { width } = event.nativeEvent.layout
            setContainerWidth(width)
          }}>
          <Pressable
            onPress={() => share(item.title, item.url)}
            style={[
              styles.buttonContainer,
              checkSlimContainer() && styles.slimButtonContainer,
            ]}>
            <IcShare />
            <Gap width={4} />
            <TextInter
              style={[styles.label, checkSlimContainer() && styles.labelSmall]}>
              Share
            </TextInter>
          </Pressable>
          <Pressable
            onPress={() => whatsappShare(item.title, item.url)}
            style={[
              styles.buttonContainer,
              checkSlimContainer() && styles.slimButtonContainer,
            ]}>
            <IcWhatsapp />
            <Gap width={4} />
            <TextInter
              style={[styles.label, checkSlimContainer() && styles.labelSmall]}>
              WhatsApp
            </TextInter>
          </Pressable>
        </View>
      )
  }
}

export default Actions

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingTop: 5,
    width: '100%',
  },
  borderTop: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.MPWhite,
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },
  slimButtonContainer: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  label: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 10,
    color: theme.colors.MPGrey3,
  },
  labelBig: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 16,
    color: theme.colors.MPGrey3,
  },
  labelSmall: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 8,
    color: theme.colors.MPGrey3,
  },
})
