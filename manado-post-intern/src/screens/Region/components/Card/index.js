// @ts-check
/* eslint-disable no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import axios from 'axios'
import React from 'react'
import { Dimensions, Image, StyleSheet, TouchableOpacity, View } from 'react-native'
import { readArticle } from '../../../../api'
import { theme } from '../../../../assets'
import { Actions, Gap, TextInter, TimeStamp } from '../../../../components'
import TTSButton from '../../../../components/atoms/TtsButton'
/** @typedef {import('../../../../api').NewsArticle} NewsArticle */
/** @typedef {import('../../../../api').ReadArticleResponse} ReadArticleResponse */

/**
 * @param {{
 *  id: number,
 *  item: NewsArticle,
 *  onPressTtsButton: (title: string) => void,
 *  onSendTitleToTts: (title: string, id: number) => void,
 *  onArticlePress: (item: NewsArticle) => void,
 *  disableTts?: boolean,
 * }} Props
 */
const Card = ({ id, item, onPressTtsButton, onSendTitleToTts, onArticlePress, disableTts = false }) => {
  // const { token } = useContext(TokenContext)
  const { width, height } = Dimensions.get('window')

  // /** @param {number} articleId */
  // const getArticle = async articleId => {
  //   console.log('gerarticlerun')
  //   try {
  //     const response = await axios.get(readArticle, {
  //       headers: {
  //         Accept: 'application/vnd.promedia+json; version=1.0',
  //         Authorization: `Bearer ${token}`,
  //       },
  //       params: { id: articleId },
  //     })

  //     /** @type {ReadArticleResponse} */
  //     const data = response.data

  //     return data.data.detail
  //   } catch (err) {
  //     if (!(err instanceof Error)) {
  //       console.error('[Region/components/Card] failed getting article! unknown error:', String(err))
  //       return null
  //     }

  //     console.error('[Region/components/Card] failed getting article! error:', err.message,
  //       '\n\nstacktrace:', err.stack
  //     )
  //     return null
  //   }
  // }

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onArticlePress(item)}
      style={styles.container}>
      <View style={styles.imageContainer}>
        <Image style={styles.image} source={{ uri: item?.photo_url }} />
      </View>
      <Gap width={14} />
      <View style={styles.informationContainer}>
        <TextInter style={styles.title} numberOfLines={4}>
          {item?.title}
        </TextInter>
        <Gap height={8} />
        <View
          style={[
            styles.TtsButton,
            { width: width * 0.5, height: height * 0.02 },
          ]}>
          <TimeStamp data={item?.published_date} />
          {/* {!disableTts && <View style={styles.WrapTts}>
            <TTSButton
              onPress={() => {
                onPressTtsButton(item?.title)
                onSendTitleToTts(item?.title, item?.id)
              }}
              getContent={id => getArticle(id).then(article => article?.content ?? null)}
              id={id}
            />
          </View>}  */}
        </View>
        <Gap height={4} />
        {/* <CategoryHorizontal /> */}
        <Gap height={8} />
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
  },
  title: {
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 14,
    color: theme.colors.dark1,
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
    justifyContent: 'space-between', // Tambahkan ini jika perlu
    alignItems: 'center',
  },
  WrapTts: {
    right: 25,
  },
})
