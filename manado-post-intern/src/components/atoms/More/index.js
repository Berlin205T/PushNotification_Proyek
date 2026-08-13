// @ts-check
import { useNavigation } from '@react-navigation/native'
import React from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { IcArrowRight, theme } from '../../../assets'
import Gap from '../Gap'
import TextInter from '../TextInter'

/** @type {import('react-native').StyleProp<import('react-native').ViewStyle>} */
const defaultStyle = {
  flexDirection: 'row',
  backgroundColor: theme.colors.MPWhite4,
  paddingVertical: 5,
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: 4,
}

const defaultLabelStyle = {
  color: theme.colors.MPBlue5,
  fontFamily: theme.fonts.inter.semiBold,
  fontSize: 14,
}

/**
 * @param {{
 *  sectionId?: string,
 *  forYou?: any,
 *  item?: any,
 *  onMorePress?: (regionId: string) => void,
 *  label?: string,
 *  containerStyle?: import('react-native').StyleProp<import('react-native').ViewStyle>,
 *  labelStyle?: { color: string, fontFamily: string, fontSize: number }
 * }} Props
 */
const More = ({
  sectionId,
  forYou,
  item,
  onMorePress,
  label = 'Lihat Lebih Banyak',
  containerStyle = defaultStyle,
  labelStyle = defaultLabelStyle,
}) => {
  /** @type {import('@react-navigation/native').NavigationProp<import('../../../routes').RoutesParam>} */
  const navigation = useNavigation()

  const handlePress = () => {
    if (onMorePress && sectionId)
      return onMorePress(sectionId)

    if (sectionId) {
      navigation.navigate('MoreNews', { sectionId })
    } else if (forYou) {
      navigation.navigate('MoreNews', { forYou: true, newsForYou: item })
    } else {
      navigation.navigate('MoreNews', { latest: true })
    }
  }

  return (
    <Pressable style={containerStyle} onPress={handlePress}>
      <TextInter style={labelStyle}>{label}</TextInter>
      <Gap width={4} />
      <IcArrowRight />
    </Pressable>
  )
}

export default More