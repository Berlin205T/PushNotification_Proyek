// @ts-check
/* eslint-disable react-hooks/exhaustive-deps */
import axios from 'axios'
import React from 'react'
import { Dimensions, Image, StyleSheet, TouchableOpacity, View } from 'react-native'
import { readArticle } from '../../../../../../api'
import { theme } from '../../../../../../assets'
import { Actions, Gap, TextInter, TimeStamp } from '../../../../../../components'
/** @typedef {import('../../../../../../systems/news/infra/adapters').MpArticle} MpArticle */
/** @typedef {import('../../../../../../api').ReadArticleResponse} ReadArticleResponse */
/** @typedef {import('../../../../../../api').ArticleDetail} ArticleDetail */

/**
 * @param {{
 *  id: string,
 *  item: MpArticle,
 *  onCardPress: (item: MpArticle) => void,
 *  onSendTitle: (title: string, id: number) => void,
 * }} Props
 */
const Card = ({ id, item, onCardPress, onSendTitle }) => {
  // const { token } = useContext(TokenContext)
  const { width, height } = Dimensions.get('window')

  // /** @param {string} id */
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
  //       console.error('[Home/components/NewsForYou/components/Card] getArticle failed! unknown error:', String(err))
  //       return null
  //     }

  //     console.error('[Home/components/NewsForYou/components/Card] getArticle failed! error:', err.message,
  //       '\n\nstacktrace:', err.stack
  //     )
  //     return null
  //   }
  // }

  // if (!article) {
  //   return (
  //     <View>
  //       {[...Array(4)].map((_, index) => (
  //         <View key={index}>
  //           <NewsPlaceholder />
  //         </View>
  //       ))}
  //     </View>
  //   )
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
        <TextInter style={styles.title}>{item?.title}</TextInter>
        <Gap height={8} />
        <View
          style={[
            styles.TtsButton,
            { width: width * 0.5, height: height * 0.03 },
          ]}>
          <TimeStamp data={new Date(item?.pubDate).toISOString()} />
          {/* <View style={styles.WrapTts}>
            <TTSButton
              onPress={() => onSendTitle(item?.title, parseInt(item?.id))}
              getContent={articleId => getArticle(String(articleId)).then(article => article?.content ?? null)}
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
    marginVertical: 4,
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
  TtsButton: {
    flexDirection: 'row',
    justifyContent: 'space-between', // Tambahkan ini jika perlu
    alignItems: 'center',
  },
  WrapTts: {
    right: 25,
  },
})
