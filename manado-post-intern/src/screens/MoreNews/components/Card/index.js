// @ts-check
/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import moment from 'moment'
import React from 'react'
import { Dimensions, Image, StyleSheet, TouchableOpacity, View } from 'react-native'
import { theme } from '../../../../assets'
import { Actions, Gap, TextInter, TimeStamp } from '../../../../components'
/** @typedef {import('../../../../api').ReadArticleResponse} ReadArticleResponse */
/** @typedef {import('../../../../api').ArticleDetail} ArticleDetail */
// /** @typedef {import('../../../../api').NewsArticle} NewsArticle */
/** @typedef {import('../../../../systems/news/infra/adapters').MpArticle} MpArticle */

/**
 * @param {{
 *  id: string,
 *  item: MpArticle,
 *  onPressTtsButton: () => void,
 *  onSendTitle: (title: string, id: number) => void,
 *  onCardPress: (item: MpArticle) => void,
 * }} Props
 */
const Card = ({ id, item, onPressTtsButton, onSendTitle, onCardPress }) => {
  // const { token } = useContext(TokenContext)
  const { width, height } = Dimensions.get('window')

  // /** @param {number} id */
  // const getArticle = async id => {
  //   try {
  //     const response = await axios.get(readArticle, {
  //       headers: {
  //         Accept: 'application/vnd.promedia+json; version=1.0',
  //         Authorization: `Bearer ${token}`,
  //       },
  //       params: { id: item?.id },
  //     })

  //     return (/** @type {ReadArticleResponse} */(response.data)).data.detail
  //   } catch (err) {
  //     if (!(err instanceof Error)) {
  //       console.error('[MoreNews/components/Card] getArticle: failed! unknown error:', String(err))
  //       return null
  //     }

  //     console.error('[MoreNews/components/Card] getArticle: failed! error:', err.message,
  //       '\n\nstacktrace: ', err.stack
  //     )
  //     return null
  //   }
  // }

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={styles.container}
      onPress={() => onCardPress(item)}>
      <View style={styles.imageContainer}>
        <Image style={styles.image} source={{ uri: item?.thumbnailUrl }} />
      </View>
      <Gap width={14} />
      <View style={styles.informationContainer}>
        <TextInter style={styles.title} numberOfLines={2}>
          {item?.title}
        </TextInter>
        <TextInter style={styles.description} numberOfLines={3}>
          {item?.description}
        </TextInter>
        <Gap height={8} />
        <View
          style={[
            styles.TtsButton,
            { width: width * 0.5, height: height * 0.02 },
          ]}>
          {/* <TimeStamp data={item?.published_date} /> */}
          <TimeStamp data={moment(item?.pubDate).format('YYYY-MM-DD HH:mm:ss')} />
          {/* <View style={styles.WrapTts}>
            <TTSButton
              onPress={() => {
                onPressTtsButton()
                onSendTitle(item?.title, item?.id)
              }}
              getContent={articleId => getArticle(articleId).then(article => article?.content ?? null)}
              id={id}
            />
          </View> */}
        </View>
        <Gap height={4} />
        {/* <CategoryHorizontal /> */}
        <Gap height={4} />
        <Actions item={item} />
      </View>
    </TouchableOpacity>
  )
}

export default Card

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 21,
    backgroundColor: theme.colors.white,
    marginVertical: 8,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.29,
    shadowRadius: 4.65,

    elevation: 7,
  },
  imageContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  image: {
    resizeMode: 'cover',
    width: '100%',
    height: '100%',
    flex: 1,
    borderRadius: 10,
  },
  informationContainer: {
    flex: 1,
    width: '100%',
  },
  title: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 14,
    color: theme.colors.dark1,
  },
  description: {
    fontFamily: theme.fonts.inter.regular,
    fontSize: 12,
    color: theme.colors.grey1,
  },
  categoriesContainer: {
    flexDirection: 'row',
  },
  categories: {
    marginHorizontal: 8,
    marginVertical: 5,
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 10,
    color: theme.colors.grey1,
  },
  TtsButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wrapperButton: {

    flexDirection: 'row',
    justifyContent: 'space-between', // Tambahkan ini jika perlu
    alignItems: 'center',
  },
  WrapTts: {
    right: 25,
  },
})
