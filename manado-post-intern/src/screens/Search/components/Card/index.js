// @ts-check

import moment from 'moment'
import React from 'react'
import { StyleSheet, TouchableOpacity } from 'react-native'
import { theme } from '../../../../assets'
import { Gap, TextInter, TimeStamp } from '../../../../components'
/** @typedef {import('../../../../systems/news/infra/adapters').MpArticle} MpArticle */
/** @typedef {import('@react-navigation/native-stack').NativeStackNavigationProp<import('../../../../routes').RoutesParam, "Search", undefined>} ParamSearchNav */

/**
 * @param {Object} props
 * @param {MpArticle} props.item
 * @param {ParamSearchNav} props.parentNav
 */
const Card = ({ item, parentNav }) => {
  return <TouchableOpacity
    activeOpacity={0.8}
    style={styles.container}
    onPress={() => parentNav.navigate('Article', { articleId: item?.id })}
  >
    <TextInter style={styles.title}>{item?.title}</TextInter>

    <Gap height={8} />

    {/* <TimeStamp data={item?.pubDate} /> */}
    <TimeStamp data={moment(item?.pubDate).format('YYYY-MM-DD HH:mm:ss')} />

    <Gap height={4} />

    {/* <CategoryHorizontal /> */}
  </TouchableOpacity>
}

export default Card

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingHorizontal: 21,
    paddingVertical: 8,
  },
  title: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 14,
    color: theme.colors.dark1,
  },
})
