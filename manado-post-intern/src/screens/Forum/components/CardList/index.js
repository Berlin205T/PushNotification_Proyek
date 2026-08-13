// @ts-check
/* eslint-disable */

import AsyncStorage from '@react-native-async-storage/async-storage'
import { FirebaseAuthTypes } from '@react-native-firebase/auth'
import database from '@react-native-firebase/database'
import storage from '@react-native-firebase/storage';
import dynamicLinks from '@react-native-firebase/dynamic-links'
import { useNavigation } from '@react-navigation/native'
import moment from 'moment'
import React, { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Alert, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { RefreshControl } from 'react-native-gesture-handler'
import Share from 'react-native-share'
import Card from '../Card'
import CardPlaceholder from '../SkeletonPlaceholder/CardPlaceholder'
import VerificationModal from '../VerificationModal'
/** @typedef {import('../../StatusTimeline').ForumPost} ForumPost */
/** @typedef {import('../../StatusTimeline').ForumPosts} ForumPosts */
/** @typedef {ForumPost & {id: string, isUpvoted: boolean, isDownvoted: boolean, isJournalist: boolean}} ForumPostExtra */
/** @typedef {import('../../StatusTimeline').SortOptions} SortOptions */
/** @typedef {import('@react-native-firebase/dynamic-links').FirebaseDynamicLinksTypes.DynamicLink} DynamicLink */
/** @typedef {import('../../StatusTimeline').ForumPostComments} ForumPostComments */
/** @typedef {import('../../../Home/components/ActionSection').HomeBottomTabRouteProps} HomeBottomTabRouteProps */

/** 
 * @param {number} lastDate
 * @param {number} delay
 */

const isDelayOver = (lastDate, delay) =>
  Date.now() - lastDate > delay

/**
 * @param {{
 *  selectedPost?: ForumPostExtra,
 *  onReportPress?: (id: string) => void,
 *  connection?: boolean,
 *  sortOption: {id: number, label: string, sortKey: SortOptions},
 *  userId?: string | null,
 *  selectedCategory?: string,
 *  currentUser: FirebaseAuthTypes.User | null,
 *  setVerificationModal: React.Dispatch<React.SetStateAction<React.JSX.Element | null>>,
 *  isUserJournalist: boolean | null,
 *  journalists: {[userId: string]: string}
 * }} Props
 */
const CardList = ({
  selectedPost,
  onReportPress,
  connection,
  sortOption,
  userId,
  selectedCategory,
  currentUser,
  setVerificationModal,
  isUserJournalist,
  journalists
}) => {
  /** @type {ReturnType<typeof useNavigation<HomeBottomTabRouteProps>>} */
  const navigation = useNavigation()

  const [posts, setPosts] = useState(/** @type {Array<ForumPostExtra>} */([]))
  const [loading, setLoading] = useState(false)
  // const [profileImages, setProfileImages] = useState(/** @type {{[key: string]: string}} */({}))
  const [subscriptionStatuses, setSubscriptionStatuses] = useState(/** @type {{[userId: string]: boolean}}*/({}))
  const [nextPageOffset, setNextPageOffset] = useState(/** @type {{value: string | number , key: string} | null} */(null))
  const [nextFilteredPagePostCount, setNextFilteredPagePostCount] = useState(1)
  const lastVoteTime = useRef(/** @type {{[key: string]: number}} */({}))

  // Fungsi untuk memeriksa status langganan
  const fetchSubscriptionStatuses = useCallback(
    /** @param {Array<ForumPost & {id: string, isUpvoted: boolean, isDownvoted: boolean}>} posts */
    async posts => {
      //remove duplicates (it can occur if same user has multiple posts)
      const uniqueUserIds = [...new Set(posts.map(post => post.userId))]

      //remove userIds of already fetched subscription statuses
      const userIdsToFetch = uniqueUserIds.filter(userId => !subscriptionStatuses.hasOwnProperty(userId))

      if (userIdsToFetch.length === 0) {
        console.log('[Forum/component/Card] fetchSubscriptionStatuses: no new userIds to fetch subscription statuses for')
        return
      }

      /** @type {{[userId: string]: boolean}} */
      const statuses = {}

      await Promise.all(userIdsToFetch.map(async id => {
        try {
          const subscription = (await database().ref(`users/${id}/subscription`).once('value')).val()
          statuses[id] = subscription && !subscription.isExpired
        } catch (error) {
          const err = !(error instanceof Error) ? new Error(String(error)) : error;

          console.error('[Forum/component/Card] Error fetching subscription for userId', id, ':', err.message)
          console.trace('[Forum/component/Card] Error fetching subscription for userId', id)
          statuses[id] = false // Default tidak berlangganan jika error
        }
      }))

      setSubscriptionStatuses(prevState => ({ ...prevState, ...statuses }))
    }, [subscriptionStatuses])

  const fetchPosts = useCallback(
    /** @param {{key: string, value: any} | null} next */
    async next => {
      console.log('[Forum/component/Card] fetchPost: running! next', next)

      setLoading(true)

      if (!next)
        setPosts([])

      try {
        //for reference, the sortOption's are:
        // {id: 1, label: 'Laporan Terbaru', sortKey: 'postDateNew'},
        // {id: 2, label: 'Laporan Terlama', sortKey: 'postDateOld'},
        // {id: 3, label: 'Upvote Tertinggi', sortKey: 'upVote'},
        // {id: 4, label: 'Downvote Tertinggi', sortKey: 'downVote'},
        // {id: 5, label: 'Laporan Anda', sortKey: 'userPosts'},
        /** @type {{[id: number]: 'createDate' | 'upVote' | 'downVote' | 'userId'}} */
        const sortFieldMapping = {
          1: 'createDate',
          2: 'createDate',
          3: 'upVote',
          4: 'downVote',
          5: 'userId',
        }

        const initialLoadOrRefresh = !next
        const sortByOldestPost = sortOption.id === 2
        const filterByUserId = sortOption.id === 5
        //for the initial load we get 3 but the next one we get 13 not 12 cuz we
        //gonna dump the first element of the page other than the first
        const limitCount = initialLoadOrRefresh ? 3 : 13

        let query = database().ref('forum/post').orderByChild(sortFieldMapping[sortOption.id])

        if (filterByUserId) {
          //special handling for filtering by userId's
          query = initialLoadOrRefresh ? query.endAt(userId || '') : query.endAt(userId || '', next.key)

          query = query.limitToLast(limitCount)
        } else {
          if (!initialLoadOrRefresh) {
            //setting offset for when loading the next page
            query = sortByOldestPost ? query.startAt(next.value, next.key) : query.endAt(next.value, next.key)
          }

          //setting range
          query = sortByOldestPost ? query.limitToFirst(limitCount) : query.limitToLast(limitCount)
        }

        /** @type {ForumPosts | null} */
        const data = (await query.once('value')).val()

        // console.log('[Forum/component/Card] List of posts returned from firebase: ', data)

        if (!data) {
          console.log('[Forum/component/Card] Fetching posts returned null')
          setLoading(false)
          return
        }

        /** @type {Array<ForumPost & {id: string}>} */
        const postsArray = Object.keys(data)
          .map(id => ({ id, ...data[id] }))
          .sort((a, b) => {
            const field = sortFieldMapping[sortOption.id]
            const sameValue = a[field] === b[field]
            const smallerThanNext = a[field] < b[field]
            const isSortingFromOldestPost = sortOption.id === 2

            return sameValue ?
              //if both element target field returns same value, sort by id
              //lexicographically (inverted) ['b', 'a'] because the condition
              //of sameValue is only will be possible if the user sorted by
              //upVote, downVote, or userId, in which three of them is sorted
              //in reverse ['b', 'a'] (as noted by the firebase query above
              //that uses .endAt() and .limitToLast())
              //
              //we're basically chipping away from the end to the start, and so
              //the lexicograpic sort has to be inverted so that the last element
              //of the array is the smallest 'key' value of the current page, and
              //we work from there in reverse for the next page
              a.id < b.id ? 1 : -1
              :
              //else both element has different value in the target field
              isSortingFromOldestPost ?
                //sort oldest to newest
                //
                //negative value indicates a came before b in the list, and in reverse
                //['2004', '2005'], ['a', 'b']
                smallerThanNext ? -1 : 1
                :
                //sort newest to oldest
                //
                //flipped it, now negative value indicates a came after b in the list, and in reverse
                //['2005', '2004'], ['b', 'a']
                smallerThanNext ? 1 : -1
          })
          //since the way filter post by userId works is by ordering it by the userId
          //then if the offset and range reaches the end of the posts by the same userId
          //it'll start to bleed other userId's post into the result.
          //
          //so we'll do client side filtering to make sure that if the end of the posts
          //by the current userId is reached, then the array should've be empty instead
          //of bleeding into the next set of posts by the next userId
          //
          //the last 'true' return in the ternary is for when not filtering by userId
          .filter(post => filterByUserId ? post.userId === userId : true)

        // Load upvote/downvote status from AsyncStorage
        const embeddedUpvoteData = await Promise.all(postsArray.map(async post => ({
          ...post,
          isUpvoted: (await AsyncStorage.getItem(`card_${post.id}_isUpvoted`)) === 'true' || false,
          isDownvoted: (await AsyncStorage.getItem(`card_${post.id}_isDownvoted`)) === 'true' || false,
        })))

        // embed info if poster is a journalist by checking if it's exists in journalists list
        const updatedPostsArray = embeddedUpvoteData.map(post => ({
          ...post,
          isJournalist: Object.hasOwn(journalists, post.userId)
        }))

        //we're getting the next page of the posts, skip the first returned element of the next page
        //because it was the last page's last element
        //
        //not skipping would cause console warning about duplicated key
        if (next)
          updatedPostsArray.shift()

        // Mengambil status langganan pengguna
        await fetchSubscriptionStatuses(updatedPostsArray)

        //we've reached the end of the forum posts after the front element of the array is popped
        //and the array is empty
        const lastElement = updatedPostsArray.length < 0 ? null : updatedPostsArray[updatedPostsArray.length - 1]

        //sets this so that next time we'll be pulling data from firebase
        //we will continue pulling older and older posts past the last loaded posts
        //
        //if lastElement isn't null then there's still something there to pull next time
        setNextPageOffset(lastElement ?
          { key: lastElement.id, value: lastElement[sortFieldMapping[sortOption.id]] }
          :
          null
        )

        //filtering by category is performed client-side because firebase can't do multiple
        //orderBy clauses
        const filteredPosts = updatedPostsArray.filter(post =>
          selectedCategory && selectedCategory !== 'all' ?
            (post.category && post.category.toLowerCase()) === selectedCategory.toLowerCase()
            :
            true
        )

        setNextFilteredPagePostCount(filteredPosts.length)

        setPosts(prevState => !next ? filteredPosts : [...prevState, ...filteredPosts])
        setLoading(false)

        // /** @type {{[key: string]: string}} */
        // const profileImagesData = {}

        // await Promise.all(filteredPosts.map(async post => {
        //   const userPhotoRef = await database().ref(`users/${post.userId}/photo`).once('value')

        //   if (!userPhotoRef.exists()) {
        //     console.warn('[Forum/component/Card] profileImagesData processing: ' +
        //       "can't get user (id:" + post.userId + ') profile picture! ' +
        //       "either the user or the user's profile pic doesn't exist",
        //     )

        //     return
        //   }

        //   /** @type {string} */
        //   const userPhoto = userPhotoRef.val()

        //   if (userPhoto === post.userPhoto)
        //     return

        //   profileImagesData[post.userId] = userPhoto
        // }))

        // setProfileImages(profileImagesData)
      } catch (error) {
        if (!(error instanceof Error)) {
          console.error('[Forum/component/Card] fetchPost: error getting error message, raw error data:', error)
          setLoading(false)
          return
        }

        console.error('[Forum/component/Card] fetchPost: error during fetching/processing:', error.message)
        console.trace('[Forum/component/Card] fetchPost: error during fetching/processing', error.stack)
        setLoading(false)
      }
    }, [sortOption, selectedCategory, userId, journalists])

  useEffect(() => {
    if (!selectedPost) {
      fetchPosts(null)
      return
    }

    setPosts([selectedPost])
  }, [selectedPost, sortOption, selectedCategory])

  useEffect(() => {
    //if selectedPost value isn't null/undefined then we're
    //currently looking at just one post. no need to do stuff
    //here
    if (selectedPost)
      return

    //don't do this on normal feed
    if (selectedCategory === 'all')
      return

    //if the current page has something in it AND
    //if the next fetched page after category filtering
    //also had something in it
    //
    //the condition of which nextFilteredPagePostCount be
    //0 is when the fetchPosts() above fetched the next page,
    //there's something in it but after filtering by category
    //that page became empty, therefore if the next page
    //don't contain any post matching our category, then continue
    //fetching the next page
    if (posts.length > 0 && nextFilteredPagePostCount > 0)
      return

    //to prevent spamming the firebase with get requests.
    //we'll wait till fetchPosts() above finished before
    //running the next page fetch
    if (loading)
      return

    //if nextSortTimestamp is null, then we're at the very end
    //of the posts collection
    if (!nextPageOffset)
      return

    console.log(`[Forum] current filter (${selectedCategory}) screen is blank, getting the next page`)

    fetchPosts(nextPageOffset)
  }, [posts, nextPageOffset, loading, nextFilteredPagePostCount])

  useEffect(() => {
    /** @param {DynamicLink | null} link */
    const handleDynamicLink = async link => {
      if (!link) {
        console.log('[Forum/component/Card] handleDynamicLink: link is null!')
        return
      }

      if (link.url.includes('/post/')) {
        const postId = link.url.split('/post/')[1]
        navigation.getParent()?.navigate('DetailStatus', { postId })
      }
    }

    const unsubscribe = dynamicLinks().onLink(handleDynamicLink)
    dynamicLinks().getInitialLink().then(handleDynamicLink) // Handle if app was closed

    return () => unsubscribe()
  }, [navigation])

  const handleUpvote = useCallback(
    /** @param {ForumPostExtra} post*/
    async post => {
      const { id, isUpvoted, isDownvoted } = post

      if (!isDelayOver(lastVoteTime.current[id] || 0, 2000))
        return;

      lastVoteTime.current[id] = Date.now();

      const wasUpvoted = isUpvoted;
      const wasDownvoted = isDownvoted;
      const willUpvote = !wasUpvoted;

      const updateUpvote = {
        upVote: database.ServerValue.increment(willUpvote ? 1 : -1),
      };

      await database().ref(`forum/post/${id}`).update(updateUpvote);
      await AsyncStorage.setItem(`card_${id}_isUpvoted`, willUpvote ? 'true' : 'false');

      if (wasDownvoted && willUpvote) {
        const updateDownvote = {
          downVote: database.ServerValue.increment(-1),
        }
        await database().ref(`forum/post/${id}`).update(updateDownvote);
        await AsyncStorage.setItem(`card_${id}_isDownvoted`, 'false');
      }

      // Local state update
      setPosts(prevPosts => prevPosts.map(post => {
        if (post.id !== id) return post;

        return {
          ...post,
          isUpvoted: willUpvote,
          isDownvoted: wasDownvoted && willUpvote ? false : post.isDownvoted,
          upVote: post.upVote + (willUpvote ? 1 : -1),
          downVote: wasDownvoted && willUpvote ? post.downVote - 1 : post.downVote,
        };
      }));

      console.log(`[CardList] wasUpvoted: ${wasUpvoted}; wasDownvoted: ${wasDownvoted} => willUpvote: ${willUpvote}`);
    }, [])


  /** @param {ForumPostComments | ''} comments */
  const countTotalComments = comments => {
    if (comments === '') return 0

    let totalCount = Object.keys(comments).length // Hitung jumlah komentar utama

    Object.values(comments).forEach(comment => {
      if (comment.replies)
        totalCount += Object.keys(comment.replies).length // Tambahkan jumlah balasan
    })

    return totalCount
  }

  const handleDownvote = useCallback(
    /** @param {ForumPostExtra} post */
    async post => {
      const { id, isUpvoted, isDownvoted } = post

      if (!isDelayOver(lastVoteTime.current[id] || 0, 2000))
        return;

      lastVoteTime.current[id] = Date.now();

      const wasUpvoted = isUpvoted;
      const wasDownvoted = isDownvoted;
      const willDownvote = !wasDownvoted; // toggle

      const updateDownvote = {
        downVote: database.ServerValue.increment(willDownvote ? 1 : -1),
      };

      await database().ref(`forum/post/${id}`).update(updateDownvote);
      await AsyncStorage.setItem(`card_${id}_isDownvoted`, willDownvote ? 'true' : 'false');

      if (wasUpvoted && willDownvote) {
        const updateUpvote = {
          upVote: database.ServerValue.increment(-1),
        }
        await database().ref(`forum/post/${id}`).update(updateUpvote);
        await AsyncStorage.setItem(`card_${id}_isUpvoted`, 'false');
      }

      // Update local state
      setPosts(prevPosts => prevPosts.map(post => {
        if (post.id !== id) return post;

        return {
          ...post,
          isDownvoted: willDownvote,
          isUpvoted: wasUpvoted && willDownvote ? false : post.isUpvoted,
          downVote: post.downVote + (willDownvote ? 1 : -1),
          upVote: wasUpvoted && willDownvote ? post.upVote - 1 : post.upVote,
        };
      }));

      console.log(`[CardList] wasUpvoted: ${wasUpvoted}; wasDownvoted: ${wasDownvoted} => willDownvote: ${willDownvote}`);
    }, [])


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
      })

      return link
    } catch (error) {
      if (!(error instanceof Error)) {
        console.error('[Forum/component/Card] generateLink: failed! unknown error:', error)
        return
      }

      console.error('[Forum/component/Card] generateLink: failed! error message:', error.message)
      console.trace('[Forum/component/Card] generateLink: failed! stack:', error.stack)
    }
  }

  const handleSharePost = useCallback(
    /** @param {ForumPostExtra} post */
    async post => {
      console.log('[Forum/component/Card] handleSharePost: called with postId:', post.id)

      const link = await generateLink(post.id)
      if (!link) {
        console.error('[Forum/component/Card] handleSharePost: failed generating link! discontinuing execution')
        return
      }

      Share.open({
        title: 'Coba liat ini yang qt share!',
        message: `Coba liat ini yang qt share di aplikasi Manado Post: ${link}`,
      })
        .then(res => console.log('[Forum/component/Card] handleSharePost: share success!', res))
        .catch(err => console.error('[Forum/component/Card] handleSharePost: share failed!', err))
    }, [])


  const handleDeletePost = useCallback(
    /** @param {ForumPostExtra} p */
    p => {
      return Alert.alert(
        'Hapus Laporan?',
        'Laporan anda akan dihapus. Semua jumlah upvote dan downvote serta komentar akan ikut terhapus. ',
        [
          { text: 'Batal', style: 'cancel' },
          {
            text: 'Hapus',
            style: 'destructive',
            onPress: async () => {
              try {
                if (
                  p.image &&
                  typeof p.image === 'string' &&
                  p.image.startsWith('https://firebasestorage.googleapis.com/')
                ) {
                  try {
                    // Decode the image download URL to convert any encoded characters (like %2F) 
                    // back to their original form, so we can accurately extract the Firebase Storage
                    // file path from the URL.
                    // Example:
                    // Encoded URL: "https://firebasestorage.googleapis.com/v0/b/your-app.appspot.com/o/images%2Fposts%2Fabc123?alt=media&token=..."
                    // After decodeURIComponent: "https://firebasestorage.googleapis.com/v0/b/your-app.appspot.com/o/images/posts/abc123?alt=media&token=..."
                    // - Krismarvel
                    const decodedUrl = decodeURIComponent(p.image);

                    // The purpose of the regex /\/o\/(.+)\?/ is to extract the Firebase Storage 
                    // path from a decoded download URL. This needs to be done because the post's image 
                    // field in the Firebase Realtime Database stores the download URL of the image
                    // for the corresponding post. The regex looks for the pattern "/o/" followed by one
                    // or more characters (the storage path), and stops at the first "?" character. 
                    // This is useful because Firebase Storage download URLs encode the file path 
                    // after "/o/" and before "?". The extracted path is then used to reference 
                    // and delete the image file from Firebase Storage.
                    //
                    // Example:
                    // decodedUrl: "https://firebasestorage.googleapis.com/v0/b/your-app.appspot.com/o/images/posts/abc123?alt=media&token=..."
                    // The regex will extract "images/posts/abc123" as the storage path.
                    // - Krismarvel
                    const match = decodedUrl.match(/\/o\/(.+)\?/);

                    // Check if the match variable contains
                    // the needed value (not null). match[1] holds 
                    // the captured storage path (between "/o/" and "?")
                    // - Krismarvel
                    if (match && match[1]) {
                      const storagePath = match[1];

                      // Delete the image file located at the storagePath from Firebase Storage 
                      await storage().ref(storagePath).delete();
                    }
                  } catch (err) {
                    // Log and continue; do not block post deletion
                    console.warn('[CardList] Failed to delete image from storage:', err);
                  }
                }

                // Hapus postingan dari database
                await database().ref(`forum/post/${p.id}`).remove()

                // Refresh daftar postingan
                fetchPosts(null)
              } catch (error) {
                console.error('Error deleting post:', error)
              }
            },
          },
        ],
      )
    }
    , [fetchPosts]);


  const handleShowReportSheet = useCallback(
    /** @param {ForumPostExtra} post */
    post => {
      console.log('[Forum/component/Card] handleShowReportSheet: called with postId:', post.id)

      if (!onReportPress) {
        console.warn('[Forum/component/Card] handleShowReportSheet: called with postId:', post.id, 'but no handling logic!')
        return
      }

      onReportPress(post.id)
    }, [onReportPress])

  const handleOnRefresh = () => {
    console.log('[Forum/component/Card] RefreshControl onRefresh: running!')
    fetchPosts(null)
  }

  const handleCommentBtnPressed = useCallback(
    /** @param {ForumPostExtra} p*/
    p => {
      navigation.getParent()?.navigate('DetailStatus', { post: p })
    }, [navigation])

  const handleSubmitVerificationLink = useCallback(
    /**
     * @param {ForumPostExtra} post
     * @param {string} link
     */
    (post, link) => {
      setVerificationModal(<VerificationModal
        isLinkValid={true}
        onClose={() => setVerificationModal(null)}
        onConfirm={async () => {
          try {
            if (!currentUser?.email)
              throw new Error('Current user email is not available')

            if (!isUserJournalist) {
              Alert.alert("Akses Ditolak", "Hanya jurnalis yang dapat melakukan verifikasi laporan.");
              return false;
            }

            // Create verification data
            /** @type {import('../../StatusTimeline').ForumPostVerificationData} */
            const verificationData = {
              isVerified: true,
              verificationLink: link,
              verifiedBy: currentUser?.email,
              verifiedAt: moment.utc().toISOString(),
            };

            // Save to post node
            const postRef = database().ref(`forum/post/${post.id}/verificationData`);
            await postRef.update(verificationData);

            // Create verification node
            const verificationRef = database().ref(`forum/verification/${post.id}`);
            await verificationRef.set(verificationData);

            // Update local state
            setPosts(prevState => prevState.map(p => p.id === post.id ? {
              ...p,
              verificationData: {
                ...verificationData,
              },
            } : p))

            return true;
          } catch (err) {
            const error = !(err instanceof Error) ? new Error(String(err)) : err;

            console.error('[Forum/components/CardList] handleSubmitVerificationLink: error: ',
              error.message,
              '\n\nstacktrace: ', error.stack);
            Alert.alert("Error", "Gagal menyimpan verifikasi. Silakan coba lagi.");
            return false;
          }
        }}
      />)
    }, [currentUser, isUserJournalist])

  return (
    <ScrollView style={{ width: '100%' }} refreshControl={!selectedPost && <RefreshControl refreshing={loading} onRefresh={handleOnRefresh} /> || undefined}>
      <View style={{ flex: 1, width: '100%' }}>
        {posts.length === 0 ?
          [...Array(3)].map((_, index) => <CardPlaceholder key={index} />)
          :
          posts.map(post => <Card
            key={post.id}
            post={post}
            // posterProfilePicUrl={profileImages[post.userId]}
            posterProfilePicUrl={post.userPhoto}
            posterIsActiveSubscriber={subscriptionStatuses[post.userId]}
            isPostMine={post.userId === userId}
            canVote={connection}
            isJournalist={isUserJournalist ?? false}
            onShareButtonPressed={handleSharePost}
            onDownvotePressed={handleDownvote}
            onUpvotePressed={handleUpvote}
            onDeletePostConfirm={handleDeletePost}
            onCommentButtonPressed={handleCommentBtnPressed}
            totalComments={countTotalComments(post.comments)}
            onReportButtonPressed={handleShowReportSheet}
            onVerifyReportPressed={handleSubmitVerificationLink} />)
        }
        {nextPageOffset && <TouchableOpacity
          style={{ padding: 15, alignItems: 'center', justifyContent: 'center' }}
          onPress={() => fetchPosts(nextPageOffset)}
          disabled={loading}
        >
          <Text style={{ color: 'darkblue', fontWeight: 'bold' }}> Muat lebih banyak </Text>
        </TouchableOpacity>}

        {/* need to add this specifically for iOS because 
        the bottom tab bar obscures the "Muat lebih banyak" 
        button */}
        {Platform.OS === 'ios' && <View style={{ height: 100 }} />}
      </View>
    </ScrollView>
  );
};

const MemoizedCardList = memo(CardList)

export default MemoizedCardList