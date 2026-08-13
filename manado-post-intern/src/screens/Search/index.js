// @ts-check

import React, { useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { theme } from '../../assets'
import { Gap, TextInter, TopBar } from '../../components'
import { useNews } from '../../context/NewsContext'
import { screenHeightPercentage } from '../../utils'
import { Card } from './components'
/** @typedef {import('../../systems/news/infra/adapters').MpArticle} MpArticle */

/** @param  {...any} a */
const log = (...a) => {
  if (!__DEV__)
    return

  console.log('[SearchScreen] ', ...a)
}

/** @param {...any} a */
const logErr = (...a) => {
  if (!__DEV__)
    return

  console.error('[SearchScreen] ', ...a)
}

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<import('../../routes').RoutesParam, 'Search'>}  props */
const Search = ({ navigation, route }) => {
  const { service } = useNews()
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState(/** @type {MpArticle[] | null} */(null))
  //we'll reimplement pagination later

  React.useEffect(() => {
    if (!query)
      return

    log('[on query change] query is: ', query)

    service().then(async svc => {
      if (!svc)
        return void logErr('[on query change] news fetcher service ain\'t ready')

      log('[on query change] attempting to search')

      const res = await svc.SearchByKeyword(query).catch(err => {
        logErr('[on query change] failed to search: ', err)
        return null
      })

      if (!res)
        return

      setSearchResults(Array.isArray(res.jsonContent) ?
        res.jsonContent : [res.jsonContent])

      log('[on query change] result: ', res)
    })
  }, [query])

  return <SafeAreaView style={{ flex: 1, }}>
    <ScrollView style={styles.container}>
      <TopBar type='' searchOnly={true} onSearchPress={word => setQuery(word)} />

      <Gap height={14} />
      {!!searchResults ?
        searchResults.length > 0 ?
          <>
            <View style={styles.informationContainer}>
              <TextInter style={styles.information}>
                Hasil pencarian berita untuk {query}
              </TextInter>
            </View>

            <Gap height={4} />

            {searchResults.map(news =>
              <Card key={news.id} item={news} parentNav={navigation} />
            )}
          </> :
          <View style={styles.notFoundContainer}>
            <TextInter style={styles.notFound}>
              Tidak ada berita yang sesuai dengan pencarian anda
            </TextInter>
          </View> :
        null
      }
    </ScrollView>
  </SafeAreaView>
}

export default Search

const styles = StyleSheet.create({
  topBarContainer: { zIndex: 100, },
  container: { flex: 1, backgroundColor: theme.colors.MPWhite2, },
  informationContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginHorizontal: 17,
    alignItems: 'center',
  },
  information: {
    fontSize: 14,
    fontFamily: theme.fonts.inter.medium,
    color: '#969696',
  },
  notFoundContainer: {
    alignItems: 'center',
    paddingHorizontal: 44,
    marginTop: 60,
  },
  notFoundIll: { width: 270, height: 212, },
  sorry: { fontFamily: theme.fonts.inter.bold, fontSize: 24, color: '#7D7979' },
  notFound: { fontSize: 24, color: '#7D7979', textAlign: 'center', },
  actionContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: screenHeightPercentage('5%'),
  },
})
