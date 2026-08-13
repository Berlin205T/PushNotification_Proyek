// @ts-check
/* eslint-disable prettier/prettier */
import database from '@react-native-firebase/database'
import dynamicLinks from '@react-native-firebase/dynamic-links'
import React, { useEffect, useRef, useState } from 'react'
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import Share from 'react-native-share'
import Card from '../components/Card'
import Header from '../components/Header'
import { SafeAreaView } from 'react-native-safe-area-context'
/** @typedef {import('../../../routes').RoutesParam} RoutesParam*/
/** @typedef {import('../StatusTimeline').ForumPost} ForumPost */
/** @typedef {import('../components/CardList').ForumPostExtra} ForumPostExtra  */
/** @typedef {import('../StatusTimeline').ForumPosts} ForumPosts */
/** @typedef {import('../DetailStatus').ForumPostComments} ForumPostComments */

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'SearchStatus'>} Params */
const SearchStatus = ({ navigation, route }) => {
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [posts, setPosts] = useState(/** @type {Array<ForumPost & {id: string}>} */([]))
  /** @type {ReturnType<typeof React.useRef<NodeJS.Timeout>>} */
  const timeoutId = useRef(undefined)

  const fetchPosts = async () => {
    console.log('[Forum/SearchStatus] fetchPosts: running!')

    setLoading(true)

    try {
      if (query.trim().length < 1) {
        let forumPostsQuery = database().ref('forum/post').orderByChild('postDate')
        forumPostsQuery = forumPostsQuery.limitToLast(3)

        /** @type {ForumPosts | null} */
        const data = (await forumPostsQuery.once('value')).val()

        console.log('[Forum/SearchStatus] fetchPosts: list of posts returned from firebase:', data)

        if (!data) {
          console.log('[Forum/SearchStatus] fetchPosts: firebase returned null')
          setLoading(false)
          return
        }

        /** @type { Array<ForumPost & {id: string}> } */
        const postsArr = Object.keys(data).map(id => ({ id, ...data[id] })).sort((a, b) =>
          a['postDate'] - b['postDate']
        )

        setPosts(postsArr)
        setLoading(false)
      } else {
        let forumPostsQuery = database().ref('forum/post').orderByChild('postDate')

        console.log('[Forum/SearchStatus] fetchPosts: running with query:', query)
        /** @type {Array<ForumPost & {id: string}>} */
        let postsArr = []
        let nextTimestamp = /** @type {number | null} */ (null)

        //first page
        {
          forumPostsQuery = forumPostsQuery.limitToLast(10)

          /** @type {ForumPosts | null} */
          const data = (await forumPostsQuery.once('value')).val()

          if (!data) {
            console.log('[Forum/SearchStatus] fetchPosts: firebase returned null')
            setLoading(false)
            return
          }

          const firstPagePosts = Object.keys(data).map(id => ({ id, ...data[id] })).sort((a, b) =>
            b['postDate'] - a['postDate']
          )

          nextTimestamp = firstPagePosts[firstPagePosts.length - 1].postDate

          postsArr = postsArr.concat(firstPagePosts.filter(p => {
            //check the content first
            if (p.caption.trim().toLowerCase().includes(query.toLowerCase()))
              return true

            //then check the post owner's name
            if (p.owner.trim().toLowerCase().includes(query.toLowerCase()))
              return true

            //then check by category
            if (p.owner.trim().toLowerCase().includes(query.toLowerCase()))
              return true

            return false
          }))
          console.log('[Forum/SearchStatus] fetchPosts: filtering page 1')
        }

        if (!nextTimestamp) {
          console.log('[Forum/SearchStatus] fetchPosts: completed! only searched 1 page')
          setPosts(postsArr)
          setLoading(false)
          return
        }

        let currentPage = 1

        //rest of the pages till nextTimestamp is null
        while (nextTimestamp) {
          forumPostsQuery = database().ref('forum/post').orderByChild('postDate')

          //set offset by the nextTimestamp
          forumPostsQuery = forumPostsQuery.endAt(nextTimestamp)

          //set range
          forumPostsQuery = forumPostsQuery.limitToLast(10)

          /** @type {ForumPosts | null} */
          const data = (await forumPostsQuery.once('value')).val()

          if (!data) {
            console.log('[Forum/SearchStatus] fetchPosts: firebase returned null at page', currentPage)
            break
          }

          const nextPagePosts = Object.keys(data).map(id => ({ id, ...data[id] })).sort((a, b) =>
            b['postDate'] - a['postDate']
          )

          if (nextTimestamp)
            nextPagePosts.shift()

          nextTimestamp = nextPagePosts.length > 0 && nextPagePosts[nextPagePosts.length - 1].postDate || null

          postsArr = postsArr.concat(nextPagePosts.filter(p => {
            //check the content first
            if (p.caption.trim().toLowerCase().includes(query.toLowerCase()))
              return true

            //then check the post owner's name
            if (p.owner.trim().toLowerCase().includes(query.toLowerCase()))
              return true

            //then check by category
            if (p.category?.trim().toLowerCase().includes(query.toLowerCase()))
              return true

            return false
          }))

          console.log('[Forum/SearchStatus] fetchPosts: filtering page', ++currentPage,
            ' have found ', postsArr.length, ' matches\n',
            'nextTimestamp', nextTimestamp)
        }

        console.log(`[Forum/SearchStatus] fetchPosts: completed! searched ${currentPage} page, found ${postsArr.length}`)
        setPosts(postsArr)
        setLoading(false)
        return
      }
    } catch (error) {
      if (!(error instanceof Error)) {
        console.error('[Forum/SearchStatus] fetchPosts: error getting error message, raw error data:', error)
        setLoading(false);
        return;
      }

      console.error('[Forum/SearchStatus] fetchPosts: error during fetching/processing:', error.message)
      console.trace('[Forum/SearchStatus] fetchPosts: error during fetching/processing', error.stack)
      setLoading(false);
    }
  }

  /** @param {string} postId */
  async function generateLink(postId) {
    console.log('[Forum/component/Card] generateLink: called with postId:', postId)

    try {
      const link = await dynamicLinks().buildLink({
        link: `https://manadopost.page.link/${postId}`,
        domainUriPrefix: 'https://manadopost.page.link',
        android: {
          packageName: 'com.mp.manadopost',
          fallbackUrl:
            'https://play.google.com/store/apps/details?id=com.mp.manadopost',
        },
        // ios: {
        //   bundleId: 'com.yourapp.ios',
        //   appStoreId: '123456789', // Your iOS app's App Store ID
        // },
      });

      return link;
    } catch (error) {
      if (!(error instanceof Error)) {
        console.error('[Forum/component/Card] generateLink: failed! unknown error:', error)
        return
      }

      console.error('[Forum/component/Card] generateLink: failed! error message:', error.message)
      console.trace('[Forum/component/Card] generateLink: failed! stack:', error.stack)
    }
  }

  /** @param {string} postId */
  const handleSharePost = async postId => {
    console.log('[Forum/component/Card] handleSharePost: called with postId:', postId)

    const link = await generateLink(postId);
    if (!link) {
      console.error('[Forum/component/Card] handleSharePost: failed generating link! discontinuing execution')
      return
    }

    Share.open({
      title: 'Coba liat ini yang qt share!',
      message: `Coba liat ini yang qt share di aplikasi Manado Post: ${link}`,
    })
      .then(res => console.log('[Forum/component/Card] handleSharePost: share success!', res))
      .catch(err => console.error('[Forum/component/Card] handleSharePost: share failed!', err));
  };

  /** @param {ForumPostComments | ''} comments */
  const countTotalComments = comments => {
    if (comments === '') return 0;

    let totalCount = Object.keys(comments).length; // Hitung jumlah komentar utama

    Object.values(comments).forEach(comment => {
      if (comment.replies)
        totalCount += Object.keys(comment.replies).length; // Tambahkan jumlah balasan
    });

    return totalCount;
  };

  useEffect(() => {
    if (timeoutId.current)
      clearTimeout(timeoutId.current)

    timeoutId.current = setTimeout(() => {
      if (!loading)
        fetchPosts()

      timeoutId.current = undefined
    }, 1000)
  }, [query])

  return <SafeAreaView style={styles.container}>
    <Header {...{ query, setQuery, navigation, route }} />
    <ScrollView
      style={styles.resultsContainer}
      refreshControl={query && <RefreshControl refreshing={loading} /> || undefined}
    >
      {
        posts && posts.map(p => <Card
          key={p.id}
          post={{ ...p, isUpvoted: false, isDownvoted: false }}
          posterProfilePicUrl={p.userPhoto}
          onShareButtonPressed={p => handleSharePost(p.id)}
          onDownvotePressed={_ => { }}
          onUpvotePressed={_ => { }}
          onDeletePostConfirm={_ => { }}
          onCommentButtonPressed={p => navigation.navigate('DetailStatus', { post: p })}
          totalComments={countTotalComments(p.comments)}
          squareAspectRatio={true}
          onReportButtonPressed={_ => { }}
        />) ||
        <Text style={styles.text}>Tidak dapat menemukan pencarian.</Text>
      }
    </ScrollView>
  </SafeAreaView>
}

export default SearchStatus

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E7F0F5',
    alignItems: 'center',
  },
  resultsContainer: {
    width: '100%',
    paddingHorizontal: 10,
  },
  text: {
    fontSize: 18,
    color: '#333',
    textAlign: 'center',
    marginTop: 20,
  },
})
