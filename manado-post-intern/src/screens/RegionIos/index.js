// @ts-check

import React, { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { theme } from '../../assets'
import { Gap, TopBar } from '../../components'
import { useNews } from '../../context/NewsContext'
import { regionList } from '../../data'
import { StructuredError } from '../../systems/news/infra/utils'
import { AreaSection } from '../Region/components'
import SkeletonPlaceholder from '../Region/components/SkeletonPlaceholder'
/** @typedef {import("../../routes").RoutesParam} RoutesParam */
/** @typedef {import('../../api').LatestEndPointResponse} LatestEndPointResponse */
/** @typedef {import('../../systems/news/infra/adapters').MpArticle} MpArticle */
/** @typedef {import('../../systems/news/core/entities').Channels} Channels */
// /** @typedef {import('../../api').LatestEndPointNewsList} LatestEndPointNewsList */

/**
 * @typedef {Object} OldNewsArticleStub
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} link
 * @property {string} url
 * @property {string} channel
 * @property {string} contentHtml
 * @property {number} published_date
 * @property {string} creator
 * @property {string} photo_url
 */

/**
 * @typedef {Object} LatestEndPointNewsList
 * @property {Array<OldNewsArticleStub>} latest
 * @property {string} region
 * @property {number} page
 * @property {number} total
 * @property {number} total_page
 */

/** 
 * Adapts the new data structure from news news system to match the old LatestEndpoinList data structure
 * To ensure backward compatibility
 * 
 * @param {MpArticle[]} news
 * @param {string} regionName
 * @returns {LatestEndPointNewsList}
*/
const adaptDataToOldStructure = (news, regionName) => {
  const mappedArticle = news.map(article => ({
    id: article.id,
    title: article.title,
    description: article.description,
    link: article.link,
    url: article.url,
    channel: article.channel,
    contentHtml: article.contentHtml,
    published_date: article.pubDate,
    creator: article.creator,
    photo_url: article.thumbnailUrl
  }))

  return {
    latest: mappedArticle,
    region: regionName,
    page: 1,
    total: mappedArticle.length,
    total_page: 1
  }
}

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'RegionIos'>} Param */
const RegionIos = ({ navigation }) => {
  const [data, setData] = useState(/** @type {LatestEndPointNewsList[] | null} */(null))
  const { service } = useNews()

  /** @param {string} _ */
  const onMorePressHandler = _ => navigation.navigate('Onboarding')

  const getRegion = async () => {
    const svc = await service()

    if (!svc)
      return void console.log("[RegionIOS] getRegion newsFetcherService is null")

    try {
      const results = await Promise.allSettled(
        regionList.filter(region => ['manado', 'minahasa', 'minahasaRaya']
          .includes(region.name.toLowerCase())
        ).map(async region => {
          const resp = await svc.GetLatestByChannel(
            /** @type {Channels}*/(region.alias))

          if (!resp || !Array.isArray(resp)) {
            console.log("[RegionIOS] response data is null or not an Array")
          }

          return adaptDataToOldStructure(resp?.jsonContent, region.name)
        })
      ).then(results => results.filter((results) => results.status === "fulfilled")
        .map(results => results.value))

      setData(results)
    } catch (err) {
      if (!(err instanceof Error)) {
        console.error('[RegionIos] can\'t get region data! unknown error: ', String(err))
        return null
      }

      if (err instanceof StructuredError) {
        console.error("[RegionIOS] getRegion error: ",
          err.errType, err.message, err.rawError)
      }

      console.error('[RegionIos] can\'t get region data! unknown error: ',
        err.message, '\n\nstacktrace: ', err.stack)
    }
  }

  useEffect(() => { getRegion() }, [])

  return <SafeAreaView style={styles.safeAreaView}>
    <View style={styles.topBarContainer}>
      <TopBar type="region" />
    </View>

    <ScrollView style={styles.container}>
      <Gap height={30} />

      {!data ? <>
        <SkeletonPlaceholder />
        <Gap height={9} />
      </> : data.map((item, idx) => <AreaSection
        key={idx}
        //NOTE/WARN: we intentionally disable type checking here because we're
        //using stubbed structure of NewsArticle (OldNewsArticleStub) that is
        //very similar but with few differences
        //@ts-ignore
        item={item}
        onMorePress={onMorePressHandler}
        onArticlePress={article => navigation.navigate('Article', { articleId: article.id })}
        moreButtonLabel='Masuk untuk lanjut membaca dan fitur lebih banyak'
        moreButtonLabelStyling={{ color: 'white', fontSize: 14, fontFamily: theme.fonts.inter.semiBold }}
        moreButtonStyling={{
          backgroundColor: '#268BE7',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: 14,
        }}
        disableTts
      />)}
    </ScrollView>
  </SafeAreaView>
}

export default RegionIos

const styles = StyleSheet.create({
  safeAreaView: { flex: 1, backgroundColor: theme.colors.white },
  topBarContainer: { zIndex: 100 },
  container: {
    zIndex: 0,
    flex: 1,
    backgroundColor: theme.colors.white2,
    top: -20,
  },
  storyList: { paddingLeft: 17 },
})