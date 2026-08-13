// @ts-check
/* eslint-disable prettier/prettier */
/* eslint-disable no-unused-vars */
/* eslint-disable prettier/prettier */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-shadow */
/* eslint-disable react-native/no-inline-styles */
import React from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import { IcPlus, theme } from '../../../../assets'
import { Gap, TextInter } from '../../../../components'
import More from '../../../../components/atoms/More'
import { useSnackbar } from '../../../../context/SnackbarContext'
import NewsPlaceholder from '../SkeletonPlaceholder/NewsPlaceholder'
import { Card } from './components'
/** @typedef {import('../../../../systems/news/infra/adapters').MpArticle} MpArticle */

/**
 * @param {{
 * canalModalRef: any,
 * articles: MpArticle[] | undefined,
 * preferences: any,
 * onArticlePressed: (article: MpArticle) => void,
 * }} Props
 */
const NewsForYou = ({
  canalModalRef,
  articles,
  preferences,
  onArticlePressed,
}) => {
  const { showSnackbar } = useSnackbar() // Gunakan fungsi dari SnackbarContext

  /** @param {string} title */
  const handleSendTitle = title => showSnackbar(`${title}`)

  return (
    <View>
      <View style={styles.titleContainer}>
        <TextInter style={styles.title}>Berita Untukmu</TextInter>
      </View>
      <Gap height={8} />
      {/* <View style={styles.categoriesWrapper}>
        <View style={styles.categoriesContainer}>
          <FlatList
            data={preferences}
            horizontal
            renderItem={({ item, index }) => (
              <TextInter style={styles.categories} key={index}>
                {item.name}
              </TextInter>
            )}
          />
          <Pressable
            style={{ padding: 5 }}
            onPress={() => {
              canalModalRef.current?.present()
            }}>
            <IcPlus />
          </Pressable>
        </View>
      </View> */}
      <Gap height={4} />

      {articles && articles.length > 0 ? articles.slice(0, 5).map((item, i) => <Card
        key={i}
        item={item}
        onCardPress={article => onArticlePressed(article)}
        onSendTitle={(title, _) => handleSendTitle(title)}
        id={item.id}
      />) : [...Array(5)].map((_, i) =>
        <NewsPlaceholder key={i} />
      )}

      <More forYou item={articles} />
    </View>
  )
}

export default NewsForYou

const styles = StyleSheet.create({
  titleContainer: {
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Roboto',
    color: theme.colors.MPGrey2,
    fontWeight: '700',
    marginLeft: 16,
  },
  categoriesWrapper: {
    paddingHorizontal: 20,
  },
  categoriesContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: theme.colors.white,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categories: {
    marginHorizontal: 8,
    marginVertical: 5,
    fontFamily: theme.fonts.inter.semiBold,
    fontSize: 10,
    color: theme.colors.grey1,
  },
})
