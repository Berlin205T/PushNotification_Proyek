// @ts-check

import React, { useContext, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Animated, Easing, FlatList, Image, Pressable, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { IMGMPTextPrimary, IcBack, IcMagnifying, theme } from '../../assets'
import { TextInter } from '../../components'
import { AdsContext } from '../../context/AdsContext'
import { useNews } from '../../context/NewsContext'
import { useSnackbar } from '../../context/SnackbarContext'
import { sectionList } from '../../data'
import { StructuredError } from '../../systems/news/infra/utils'
import { Card, MediumBanner, SkeletonPlaceholder } from './components'
/** @typedef {import("../../routes").RoutesParam} RoutesParam */
// /** @typedef {import('../../api').LatestEndPointResponse} LatestEndPointResponse */
// /** @typedef {import('../../api').NewsArticle} NewsArticle */
/** @typedef {import('../../systems/news/infra/adapters').MpArticle} MpArticle */

const SPACING = 10
const LIMIT_PER_PAGE = 5

/** @param  {...any} args */
const log = (...args) => __DEV__ && console.log(args)

/** @param {...any} args */
const logErr = (...args) => console.error(args)

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'MoreNews'>} Param */
const MoreNews = ({ navigation, route }) => {
  const { service } = useNews()
  const { sectionId, tag, latest, forYou, newsForYou } = route.params || {}
  // const { token } = useContext(TokenContext)
  const { medium } = useContext(AdsContext)
  const { showSnackbar } = useSnackbar()
  const insets = useSafeAreaInsets()

  const [page, setPage] = useState(0)
  // const [moreNews, setMoreNews] = useState(/** @type {NewsArticle[]}*/([]))
  const [moreNews, setMoreNews] = useState(/** @type {MpArticle[]}*/([]))
  const [isLoading, setIsLoading] = useState(false)
  const [isLoaderVisible, setIsLoaderVisible] = useState(false)
  const loaderAnimatedTop = useRef(new Animated.Value(-100)).current
  const fullNewsList = useRef(/** @type {MpArticle[]} */([]))

  const label = sectionList.find(item => item.id === sectionId)?.name

  const getMoreNews = async () => {
    const svc = await service()

    if (!svc)
      return showSnackbar('Gagal mengambil berita. Cobalah beberapa saat lagi.')

    setIsLoading(true)

    // const endpoint = sectionId || latest ? latestEndPoint : tagArticle;

    // const response = await axios.get(endpoint, {
    //   headers: {
    //     Accept: 'application/vnd.promedia+json; version=1.0',
    //     Authorization: `Bearer ${token}`
    //   },
    //   params: {
    //     ...{ page },
    //     ...(sectionId && { section_id: sectionId } || tag && { tag } || {})
    //   }
    // })
    /** @type {import('../../systems/news/core/entities').NewsEntity} */
    let response;

    //override for if 'forYou' and 'forYouNews' is defined, use that list
    if (forYou) {
      //newsForYou would've been in MpArticle[] already
      fullNewsList.current = Array.isArray(newsForYou) ? newsForYou : [newsForYou]
    }
    //otherwise pull the data from scratch thru the news module (for you is not defined)
    else {
      try {
        response = latest ?
          await svc.GetLatest() :
          sectionId ?
            await svc.GetLatestByChannel(sectionId) :
            await svc.GetLatest() //fallback

        fullNewsList.current = Array.isArray(response.jsonContent) ? response.jsonContent : [response.jsonContent]
      } catch (err) {
        if (err instanceof StructuredError) {
          logErr(err)
          showSnackbar('Gagal mengambil berita. Cobalah beberapa saat lagi.')
          setIsLoading(false)
          return;
        }

        if (err instanceof Error) {
          logErr(err)
          showSnackbar('Gagal mengambil berita. Cobalah beberapa saat lagi.')
          setIsLoading(false)
          return;
        }

        // unknown error
        logErr('Unexpected error', err)
        setIsLoading(false)
        return;
      }
    }

    // const newsList = (/** @type {LatestEndPointResponse} */ (response.data))?.data?.list?.latest

    // if (!newsList)
    //   return console.warn('[MoreNews] failed to load news! data is null');

    // setMoreNews(prevNewsList => [...prevNewsList
    //   .concat(newsList)
    //   //removes duplicated news by ID
    //   .reduce((acc, news) => acc.set(news.id, news),
    //     //Map data structure stores key value pair, this way we can just store the news
    //     //from Promedia API with 'id' as the key, any duplicated news with the same ID
    //     //will just overwrite the same key with same data, hence deduplicating the news
    //     //list
    //     /** @type {Map<number, NewsArticle>} */(new Map())).values()
    // ])

    // log('fullList: ', fullNewsList)
    const offset = page * LIMIT_PER_PAGE
    setMoreNews(fullNewsList.current.slice(offset, offset + LIMIT_PER_PAGE))
    setIsLoading(false)
  }

  // useEffect(() => { token && !isLoading && getMoreNews() }, [page, token])
  useEffect(() => { getMoreNews() }, [])

  useEffect(() => {
    if (fullNewsList.current.length < 1)
      return;

    // log('page: ', page)

    const offset = page * LIMIT_PER_PAGE
    setMoreNews(prevNewsList => {
      const newList = [
        ...prevNewsList,
        ...(fullNewsList.current.slice(offset, offset + LIMIT_PER_PAGE))
      ]

      // log('fetched news: ', newList)

      return newList
    })
    setIsLoading(false)
  }, [page])

  useEffect(() => {
    // log('isLoading: ', isLoading)
    if (isLoading) {
      loaderAnimatedTop.resetAnimation()
      setIsLoaderVisible(true)

      Animated.timing(loaderAnimatedTop, {
        toValue: 0,
        duration: 600,
        easing: Easing.bounce,
        useNativeDriver: true
      }).start()
    } else {
      Animated.timing(loaderAnimatedTop, {
        toValue: -100,
        duration: 600,
        easing: Easing.back(2),
        useNativeDriver: true
      }).start(() => {
        setIsLoaderVisible(false)
      })
    }
  }, [isLoading])

  const renderItemFactory = React.useCallback(
    /** @param {import('react-native').ListRenderItemInfo<MpArticle>} props */
    ({ item }) => <Card
      item={item}
      onPressTtsButton={() => showSnackbar(item.title)}
      onSendTitle={(title) => showSnackbar(`${title}`)}
      id={item.id}
      onCardPress={article => navigation.navigate(
        'Article',
        { articleId: article.id }
      )}
    />, [navigation, showSnackbar])

  const ListHeaderComponent = React.useMemo(() => <>
    <MediumBanner item={medium} />

    <View style={{ marginTop: SPACING * 2, marginBottom: SPACING }}>
      <TextInter style={{
        fontSize: 24,
        fontFamily: 'Roboto',
        color: theme.colors.MPGrey2,
        fontWeight: '700',
        marginLeft: 16,
      }}>
        {label || tag || (latest && 'Berita Terbaru') || 'Berita Untukmu'}
      </TextInter>
    </View>

  </>, [label, tag, latest])

  const ListFooterComponent = React.useMemo(() =>
    moreNews.length < fullNewsList.current.length ?
      //there's still more news card to load
      <>{[...Array(4)].map((_, idx) => <SkeletonPlaceholder key={idx} />)}</> :
      //all news card is already loaded, show the actual list footer
      <Pressable onPress={() => navigation.navigate('Search')} style={{
        marginTop: 8,
        marginBottom: 64,
        alignItems: 'center'
      }}>
        <TextInter>Belum ketemu beritanya?</TextInter>

        <View style={{ flexDirection: 'row', marginTop: 4 }}>
          <TextInter>Ketuk disini untuk </TextInter>
          <TextInter style={{
            color: 'blue',
            textDecorationLine: 'underline'
          }}>mencari 🔍</TextInter>
        </View>
      </Pressable>, [moreNews, navigation])

  const ListEmptyComponent = React.useMemo(() => !isLoading ?
    <View style={{
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      marginVertical: 25
    }}>
      <Text>Daftar berita kosong.</Text>
    </View> :
    //shows the intial skeleton loading placeholder cards
    (moreNews.length < fullNewsList.current.length ? <>
      {[...Array(4)].map((_, idx) => <SkeletonPlaceholder key={idx} />)}
    </> : null), [moreNews])

  return <View style={{ flex: 1, backgroundColor: theme.colors.white2 }}>
    <View style={{
      backgroundColor: theme.colors.white,
      paddingVertical: SPACING,
      paddingTop: SPACING + insets.top,
      paddingHorizontal: SPACING * 0.8,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}>
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <IcBack />
      </TouchableOpacity>

      <Image source={IMGMPTextPrimary} style={{
        resizeMode: 'contain',
        width: '35%',
        height: 50,
      }} />

      <TouchableOpacity onPress={() => navigation.navigate('Search')}>
        <IcMagnifying />
      </TouchableOpacity>
    </View>

    <View style={{ flex: 1 }}>
      <FlatList
        data={moreNews}
        renderItem={renderItemFactory}
        keyExtractor={item => item.id}
        onEndReached={() => {
          //whenever onEnd sensor detects the user is approaching the end of the 
          //list, the loading state is set to true as long as the loaded 
          //'paginated' news hasn't reached the end of the total list of news.
          //
          //otherwise it would always be false to avoid the loading indicator
          //to hang over even when all data has been completely loaded.
          setIsLoading(moreNews.length < fullNewsList.current.length)

          //since we used 0-based indexing, Math.floor(moreNews.length / 
          //LIMIT_PER_PAGE) would always return the next page indedx to fetch,
          //
          //we did this to move away from the previous technique of
          //`setPage(prevPage => prevPage + 1)` to avoid breaking the slice
          //mechanism above because of skipped page due to race condition and
          //other potential bugs.
          setPage(Math.floor(moreNews.length / LIMIT_PER_PAGE))
        }}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={ListHeaderComponent}
        // ListFooterComponent={isLoading && moreNews.length > 0 ? <ActivityIndicator size="large" /> : null}
        ListFooterComponent={ListFooterComponent}
        ListEmptyComponent={ListEmptyComponent}
      />

      {isLoaderVisible && <View style={{
        position: 'absolute',
        width: '100%',
        height: 100,
        pointerEvents: 'none',
        justifyContent: 'flex-end',
        alignItems: 'center',
        overflow: 'hidden',
      }}>
        <Animated.View style={[
          {
            backgroundColor: 'white',
            borderRadius: 99,
            alignItems: 'center',
            elevation: 8,
            justifyContent: 'center',
            padding: 8,
          },
          { transform: [{ translateY: loaderAnimatedTop }] }
        ]}>
          <ActivityIndicator size={'small'} />
        </Animated.View>

        <View style={{ height: 24 }} />
      </View>}
    </View>
  </View>
}

export default MoreNews
