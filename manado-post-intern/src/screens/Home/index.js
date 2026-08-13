
// @ts-check
/* eslint-disable prettier/prettier */

/*
 * ██████╗  ██████╗     ███╗   ██╗  ██████╗  ████████╗     ██████╗ ██╗  ██╗  █████╗  ███╗   ██╗ ██████╗  ███████╗
 * ██╔══██╗██╔═══██╗    ████╗  ██║ ██╔═══██╗ ╚══██╔══╝    ██╔════╝ ██║  ██║ ██╔══██╗ ████╗  ██║██╔════╝  ██╔════╝
 * ██║  ██║██║   ██║    ██╔██╗ ██║ ██║   ██║    ██║       ██║      ███████║ ███████║ ██╔██╗ ██║██║  ███╗ █████╗
 * ██║  ██║██║   ██║    ██║╚██╗██║ ██║   ██║    ██║       ██║      ██╔══██║ ██╔══██║ ██║╚██╗██║██║   ██║ ██╔══╝
 * ██████╔╝╚██████╔╝    ██║ ╚████║ ╚██████╔╝    ██║       ╚██████╗ ██║  ██║ ██║  ██║ ██║ ╚████║╚██████╔╝ ███████╗
 * ╚═════╝  ╚═════╝     ╚═╝  ╚═══╝  ╚═════╝     ╚═╝        ╚═════╝ ╚═╝  ╚═╝ ╚═╝  ╚═╝ ╚═╝  ╚═══╝ ╚═════╝  ╚══════╝
 *
 * ████████╗ ██╗  ██╗ ███████╗     ██████╗  ██████╗ ██████╗  ███████╗
 * ╚══██╔══╝ ██║  ██║ ██╔════╝    ██╔════╝ ██╔═══██╗██╔══██╗ ██╔════╝
 *    ██║    ███████║ █████╗      ██║      ██║   ██║██║  ██║ █████╗
 *    ██║    ██╔══██║ ██╔══╝      ██║      ██║   ██║██║  ██║ ██╔══╝
 *    ██║    ██║  ██║ ███████╗    ╚██████╗ ╚██████╔╝██████╔╝ ███████╗
 *    ╚═╝    ╚═╝  ╚═╝ ╚══════╝     ╚═════╝  ╚═════╝ ╚═════╝  ╚══════╝
 *
 * ███████╗  ██████╗ ██████╗  ███╗   ███╗  █████╗  ████████╗ ████████╗ ██╗ ███╗   ██╗  ██████╗
 * ██╔════╝ ██╔═══██╗██╔══██╗ ████╗ ████║ ██╔══██╗ ╚══██╔══╝ ╚══██╔══╝ ██║ ████╗  ██║ ██╔════╝
 * █████╗   ██║   ██║██████╔╝ ██╔████╔██║ ███████║    ██║       ██║    ██║ ██╔██╗ ██║ ██║  ███╗
 * ██╔══╝   ██║   ██║██╔══██╗ ██║╚██╔╝██║ ██╔══██║    ██║       ██║    ██║ ██║╚██╗██║ ██║   ██║
 * ██║      ╚██████╔╝██║  ██║ ██║ ╚═╝ ██║ ██║  ██║    ██║       ██║    ██║ ██║ ╚████║ ╚██████╔╝
 * ╚═╝       ╚═════╝ ╚═╝  ╚═╝ ╚═╝     ╚═╝ ╚═╝  ╚═╝    ╚═╝       ╚═╝    ╚═╝ ╚═╝  ╚═══╝  ╚═════╝
 *
 * please disable Prettier and ESLint plugins
 * before making changes and saving
 */

import database from '@react-native-firebase/database'
import React, { useContext, useEffect, useRef, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { theme } from '../../assets'
import { Banner1, Banner2, Gap } from '../../components'
import { AdsContext } from '../../context/AdsContext'
import { AuthContext } from '../../context/AuthContext'
import { useNews } from '../../context/NewsContext'
import { useSnackbar } from '../../context/SnackbarContext'
import { regionList } from '../../data'
import { StructuredError } from '../../systems/news/infra/utils'
import { screenHeightPercentage } from '../../utils'
import { checkUserPreferences } from '../../utils/checkUserPreferences'
import { ActionSection, BottomBanner, CardPoling, FullBanner, Headlines, LatestNews, MPVisionButton, NewsForYou, RealTimeWidget, SecondBanner, Story, TopBanner } from './components'
import BlueButton from './components/BlueButton'
import CanalModal from './components/NewsForYou/components/CanalModal'
/** @typedef {import('../../routes').HomeBottomTabRouteParams} HomeBottomTabRouteParams*/
/** @typedef {import('./components/BlueButton').BlueButtonConfig} BlueButtonConfig */
/** @typedef {import('../../api').NewsArticle} NewsArticle */
/** @typedef {import('../../systems/news/infra/adapters').MpArticle} MpArticle */

/** @type {(...args: any[]) => void} */
const log = (...args) => { if (__DEV__) console.log('[Home]', ...args) }
/** @type {(...args: any[]) => void} */
const logerr = (...args) => { if (__DEV__) console.error('[Home]', ...args) }

/** 
 * @param {import('@react-navigation/bottom-tabs').BottomTabScreenProps<HomeBottomTabRouteParams, 'Home'> & 
 * {parentNav: import('@react-navigation/native-stack').NativeStackNavigationProp<import('../../routes').RoutesParam, "HomeTab", undefined>}} Props 
 */
const Home = ({ navigation, parentNav }) => {
  /**
   * @typedef {{
   * preferences: {
   *  alias: string, description: string, id: number, keyword: string, name: string, title: string,
   * }[],
   * array: MpArticle[],
   * }} ForYouState
   */

  const { mpUser } = useContext(AuthContext)
  const { service: newsFetcherService } = useNews()

  const canalModalRef = useRef(/** @type {import('@gorhom/bottom-sheet/lib/typescript/types').BottomSheetModalMethods | null} */(null))
  const [forYou, setForYou] = useState(/** @type {ForYouState | null} */(null))
  const [latest, setLatest] = useState(/** @type {MpArticle[]} */([]))
  const [story, setStory] = useState(/** @type {{[region: string]: {icon: any, region: string, news: MpArticle[]}}} */({}))
  const [linkButtonConfigs, setLinkButtonConfigs] = useState(/** @type {{id: String, refPath: string, config: BlueButtonConfig}[]} */([]))
  const { top, bottom, second, full } = useContext(AdsContext)
  const [isRealTime, setisRealTime] = useState(true)
  const [isAiChatActive, setIsAiChatActive] = useState(false)

  const fetchRealtimeHarga = async () => {
    log('[fetchRealtimeHarga] called...')

    try {
      const snapshot = await database().ref('realTimePrice/isRealTimeActive').once('value')
      const status = snapshot.val()

      setisRealTime(status === 1)
    } catch (error) {
      log('Error fetching polling status:', error)
    }
  }

  const fetchAiChatStatus = async () => {
    log('[fetchAiChatStatus] called...')

    try {
      const snapshot = await database().ref('chatAi/isAiChatActive').once('value')
      const status = snapshot.val()

      setIsAiChatActive(status === 1)
    } catch (error) {
      log('Error fetching AI Chat status:', error)
    }
  }

  useEffect(() => {
    log('[Home] component mounted!')

    fetchRealtimeHarga()
    fetchAiChatStatus()

    const onfetchRealtimeHarga = database().ref('realTimePrice/isRealTimeActive')
      .on('value', snapshot => {
        const status = snapshot.val()
        setisRealTime(status === 1)
      })

    const onAiChatStatusChange = database().ref('chatAi/isAiChatActive')
      .on('value', snapshot => {
        const status = snapshot.val()
        setIsAiChatActive(status === 1)
      })

    return () => {
      database().ref('/isRealTimeActive').off('value', onfetchRealtimeHarga)
      database().ref('chatAi/isAiChatActive').off('value', onAiChatStatusChange)
    }
  }, [])

  const getLatest = async () => {
    log('[getLatest] called...')

    try {
      const latestNews = await (await newsFetcherService())?.GetLatest()

      log('[Home] getLatest: latest news:', latestNews)

      setLatest(latestNews?.jsonContent ?? [])
    } catch (error) {
      log(error)
    }
  }

  const getStory = async () => {
    log('[getStory] called...')

    try {
      const service = await newsFetcherService()

      if (!service)
        return void logerr('[Home] getStory: news fetcher service is null')

      const result = await Promise.allSettled(regionList.map(async region => {
        const news = await service.GetLatestByChannel(
          /** @type {import('../../systems/news/core/entities').Channels} */(region.alias))

        return /** @type {{icon: any, region: string, news: MpArticle[]}} */ ({
          icon: region.icon_url,
          region: region.name,
          //only get one story for each region
          news: Array.isArray(news.jsonContent) && news.jsonContent.length > 0 ? [news.jsonContent[0]] : []
        })
      })).then(results => results.filter(result => result.status === 'fulfilled')
        .map(result => result.value)
        .reduce((obj, curr) => {
          obj[curr.region] = curr

          return obj
        }, /** @type {{[region: string]: {icon: any, region: string, news: MpArticle[] }}} */({})))

      log('[Home] getStory: returned data: ', result)

      setStory(result)
    } catch (error) {
      if (!(error instanceof Error))
        return void logerr('[Home] getStory: unknown error:', error)

      if (error instanceof StructuredError)
        logerr('[Home] getStory: error:', error.errType, error.message, error.errContent)
      else
        logerr('[Home] getStory: error:', error.message, '\n\nstack: ', error.stack)
    }
  }

  /**
   * @param {Array<{
   *  alias: string,
   *  description: string,
   *  id: number,
   *  keyword: string,
   *  name: string,
   *  title: string,
   * }>} preference
   */
  const getForYouNews = async preference => {
    log('[getForYouNews] called...')
    const service = await newsFetcherService()

    if (!service)
      return void logerr('[Home] getForYouNews: service is null')

    const results = await Promise.all(preference.map(async channelPreference => {
      const resp = await service.GetLatestByChannel(
        /** @type {import('../../systems/news/core/entities').Channels} */(channelPreference.alias))

      return /** @type {MpArticle[]} */ (resp.jsonContent)
    })).then(articlesPerChannel => articlesPerChannel.flat())

    const deduplicatedNews = results.reduce((acc, curr) => {
      if (!acc.find(el => el.id === curr.id))
        acc.push(curr)
      return acc
    }, /** @type {MpArticle[]} */([]))

    setForYou({ preferences: preference, array: deduplicatedNews })
  }

  const getLinkButtons = async () => {
    log('[getLinkButtons] called...')

    try {
      const refPath = '/config/buttonLinks/home'
      const homeButtonLinksRef = database().ref(refPath)
      /** @type {{[key: string]: BlueButtonConfig} | null } */
      const homeButtonLinks = (await homeButtonLinksRef.once('value')).val()

      if (!homeButtonLinks)
        throw new Error('Data is null!')

      setLinkButtonConfigs(Object.keys(homeButtonLinks)
        .map(el => ({ id: el, refPath: refPath + '/' + el, config: homeButtonLinks[el] }))
        .filter(el => el.config.active))

    } catch (err) {
      if (!(err instanceof Error)) {
        logerr('[Home] unknown error getting latest info:', String(err))
        return null
      }

      logerr('[Home] error getting latest info: ', err.message,
        '\n\nstacktrace:', err.stack)
      return null
    }
  }

  useEffect(() => {
    log('mounted!')

    getStory()
    getLinkButtons()
    // getHeadline()
    getLatest()
  }, [])

  useEffect(() => {
    if (!mpUser)
    {
      console.log('User not found, returning')

      //populate forYouNews with fallback values
      getForYouNews(
        [
          {
            alias: 'kapol',
            description: 'kapol',
            id: -1,
            keyword: 'kapol',
            name: 'kapol',
            title: 'kapol',
          }
        ]
      )
      
      return;
    }

    checkUserPreferences(mpUser)
      .then(res => {
        console.log('User preferences found, getting for you news')
        const preferences = []

        if (res.channel && Array.isArray(res.channel))
          preferences.push(...res.channel)

        if (res.region && Array.isArray(res.region))
          preferences.push(...res.region)

        getForYouNews(preferences)
      })
      .catch(error => {
        if (error.message === 'User preferences not found')
        {
          //populate forYouNews with fallback values
          getForYouNews(
            [
              {
                alias: 'kapol',
                description: 'kapol',
                id: -1,
                keyword: 'kapol',
                name: 'kapol',
                title: 'kapol',
              }
            ]
          )

          console.log('User preferences not found, navigating to ChooseCanal')
          navigation.getParent()?.navigate('ChooseCanal')
        }
        else
          logerr('[Home] checkUserPreferences: error: ', error.message)
      })
  }, [mpUser])

  return <View style={{ flex: 1 }}>
    <ScrollView style={styles.bodyContainer}>

      <Gap height={4} />

      <Story items={story} parentNav={parentNav} />

      <ActionSection parentNav={navigation.getParent()} preferences={mpUser?.preferences} />

      {top && <TopBanner item={top} />}

      {linkButtonConfigs.length > 0 && linkButtonConfigs.map(e => <BlueButton
        key={e.id} id={e.id} initConfig={e.config} refPath={e.refPath}
      />)}

      {isRealTime && <RealTimeWidget parentNav={navigation.getParent()} />}

      <Headlines data={latest} />

      <Gap height={12} />

      {second && <SecondBanner item={second} />}

      <Gap height={12} />

      <NewsForYou
        canalModalRef={canalModalRef}
        //sort descending
        articles={forYou?.array.sort((a, b) => b.pubDate - a.pubDate)}
        preferences={forYou?.preferences}
        onArticlePressed={article => navigation.getParent()?.navigate(
          'Article',
          { articleId: article.id }
        )}
      />

      <Gap height={25} />

      <Banner2 />

      <LatestNews item={latest} />

      <Gap height={12} />

      {bottom && <BottomBanner item={bottom} />}

      <Gap height={12} />

      {full && <FullBanner item={full} />}

      <Banner1 />

      <Gap height={screenHeightPercentage('11%')} />
    </ScrollView>

    <View style={styles.wrapAiChatBtn}>
      {/* {isAiChatActive && <AiChatButton navigation={navigation} />} */}
    </View>

    <CanalModal canalModalRef={canalModalRef} preferences={forYou?.preferences} />
  </View>
}

export default Home

const styles = StyleSheet.create({
  safeAreaView: { flex: 1, backgroundColor: theme.colors.white2, },
  bodyContainer: { flex: 1, },
  wrapAiChatBtn: {
    position: 'absolute', // Mengatur tombol di posisi tetap
    bottom: 0, // Jarak dari bawah layar
    right: 0, // Jarak dari kanan layar
    alignItems: 'center', // Pusatkan horizontal di dalam View
    justifyContent: 'center', // Pusatkan vertikal di dalam View
  },
  mpVisionBtn: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  mpVisionBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
