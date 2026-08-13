// @ts-check

import React, { useCallback, useEffect, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { theme } from '../../assets'
import { Banner2, TopBar } from '../../components'
import { useNews } from '../../context/NewsContext'
import { useSnackbar } from '../../context/SnackbarContext'
import { regionList } from '../../data'
import { StructuredError } from '../../systems/news/infra/utils'
import { AreaSection } from './components'
import SkeletonPlaceholder from './components/SkeletonPlaceholder'
/** @typedef {import('../../routes').HomeBottomTabRouteParams} HomeBottomTabRouteParams*/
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
 * Adapts the new data structure from news new system to match 
 * LatestEndpointNewsList shape to ensure backward compatibility
 *
 * @param {MpArticle[]} news
 * @param {string} regionName
 * @returns {LatestEndPointNewsList}
 *
 */
const adaptDataToOldStructure = (news, regionName) => {
  // we passed the news directly since the news 
  // should always be the .jsonContent we need
  const mappedArticle = news.map((article) => ({
    id: article.id,
    title: article.title,
    description: article.description,
    link: article.link,
    url: article.url,
    channel: article.channel,
    contentHtml: article.contentHtml,
    // this to ensure backward compatibility with old NewsArticle
    published_date: article.pubDate,
    creator: article.creator,
    // this to ensure backward compatibility with old NewsArticle
    photo_url: article.thumbnailUrl,
  }))

  return {
    latest: mappedArticle,
    region: regionName,
    page: 1,
    total: mappedArticle.length,
    total_page: 1,
  }
}

/** @param {import('@react-navigation/bottom-tabs').BottomTabScreenProps<HomeBottomTabRouteParams, 'Region'>} Props */
const Region = ({ navigation }) => {
  const { showSnackbar } = useSnackbar()
  const [data, setData] = useState(/**@type {LatestEndPointNewsList[] | null}*/(null))
  const { service } = useNews()

  const getRegion = async () => {
    const svc = await service()

    if (!svc)
      return void console.log('[Region] getRegion NewsFetcherService is null')

    try {
      const results = await Promise.allSettled(regionList.map(async region => {
        console.log(`[Region] fetching news for Region: ${region.alias}`)

        const resp = await svc.GetLatestByChannel(
          /** @type {Channels}*/(region.alias))

        const filteredResponse = resp?.jsonContent.slice(0, 5)
        return adaptDataToOldStructure(filteredResponse, region.name)
      })).then(results => results.filter(results => results.status === 'fulfilled')
        .map(results => results.value))

      setData(results.filter(item => item !== null))
    } catch (err) {
      if (!(err instanceof Error)) {
        console.error('[Region] can\'t get region data! unknown error: ', String(err))
        return null
      }

      if (err instanceof StructuredError) {
        console.error('[Region] getRegion error: ',
          err.errType, err.message, err.rawError)
        return null
      }

      console.error('[Region] can\'t get region data! unknown error: ',
        err.message, '\n\nstacktrace: ', err.stack)
      return null
    }
  }

  const optimizedItemRender = useCallback(
    /** @param {{item: LatestEndPointNewsList}} param */
    ({ item }) => <AreaSection
      //NOTE/WARN: we intentionally disable type checking here because we're
      //using stubbed structure of NewsArticle (OldNewsArticleStub) that is
      //very similar but with few differences
      //@ts-ignore
      item={item}
      onArticlePress={article => navigation.getParent()?.navigate('Article', { articleId: article.id })}
      onTtsPress={title => showSnackbar(title)}
    />, [])

  useEffect(() => { getRegion() }, [])

  return <View style={styles.safeAreaView}>
    <TopBar type="region" />

    {!data ? <SkeletonPlaceholder /> : <FlatList
      data={data}
      keyExtractor={data => data.region}
      renderItem={optimizedItemRender}
      ListHeaderComponent={<Banner2 />}
      windowSize={2}
      maxToRenderPerBatch={4}
      updateCellsBatchingPeriod={25}
      initialNumToRender={1}
    />}

    {/* <View style={styles.wrapAiChatBtn}>
        <AiChatButton navigation={navigation} />
      </View> */}
  </View>
}

export default Region

const styles = StyleSheet.create({
  safeAreaView: {
    flex: 1,
    backgroundColor: theme.colors.white,
  },
  wrapAiChatBtn: {
    position: 'absolute', // Mengatur tombol di posisi tetap
    bottom: 0, // Jarak dari bawah layar
    right: 0, // Jarak dari kanan layar
    alignItems: 'center', // Pusatkan horizontal di dalam View
    justifyContent: 'center', // Pusatkan vertikal di dalam View
  },
})
