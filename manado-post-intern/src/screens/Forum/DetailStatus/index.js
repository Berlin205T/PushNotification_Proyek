// @ts-check
import BottomSheet from '@gorhom/bottom-sheet'
import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import auth from '@react-native-firebase/auth'; // Import Firebase Auth untuk mendapatkan user
import database, { FirebaseDatabaseTypes } from '@react-native-firebase/database'; // Import Firebase Realtime Database
import dynamicLinks from '@react-native-firebase/dynamic-links'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, StyleSheet, Text, View } from 'react-native'
import { GestureHandlerRootView, ScrollView, TextInput, TouchableOpacity } from 'react-native-gesture-handler'
import Share from 'react-native-share'
import { IcBackBlue, IcSend, IcSendFix } from '../assets'
import Card from '../components/Card'
import Comment from '../components/Comment'
import ReportBottomSheet from '../components/ReportBottomSheet'
import { SafeAreaView } from 'react-native-safe-area-context';
/** @typedef {import('../components/CardList').ForumPostExtra} ForumPostExtra */
/** @typedef {import('../StatusTimeline').ForumPostComments} ForumPostComments */
/** @typedef {import('../StatusTimeline').ForumPostCommentsReplies} ForumPostCommentsReplies */
/** @typedef {import('../../../routes').RoutesParam} RoutesParam */

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'DetailStatus'>} Param */
const DetailStatus = ({ navigation, route }) => {
  const _currentUser = auth().currentUser
  const [post, setPost] = useState(route.params.post)
  const user = {
    userId: _currentUser && _currentUser.uid || '', // userId dari auth
    fullName: _currentUser && _currentUser.displayName || 'Pengguna Tanpa Nama', // Nama user dari auth
    userProfile: _currentUser && _currentUser.photoURL || null,
  }

  const [commentText, setCommentText] = useState('')
  const [comments, setComments] = useState(/** @type {ForumPostComments} */({}))
  const [replyingTo, setReplyingTo] = useState(/** @type {{commentId: any, username: any} | null}*/(null))
  const [isBottomSheetVisible, setBottomSheetVisible] = useState(false)
  const [postedId, setPostedId] = useState(/** @type {string | null} */(null))
  const [isConnected, setIsConnected] = useState(/** @type {boolean | null} */(null))
  const [lastVoteTime, setLastVoteTime] = useState(/** @type {{[key: string]: number}} */({}))

  /** @type {React.RefObject<import('@gorhom/bottom-sheet/lib/typescript/types').BottomSheetMethods | null>} */
  const bottomSheetRef = useRef(null)
  const snapPoints = useMemo(() => ['100%'], [])

  useEffect(() => {
    //--------connection listener setup
    const unsubscribe = NetInfo.addEventListener(state => setIsConnected(state.isConnected))
    //--------

    //--------comment section changes listener setup
    const commentsRef = database().ref(`forum/post/${post.id}/comments`) // Path yang benar

    /** @param {FirebaseDatabaseTypes.DataSnapshot} snapshot */
    const onCommentsChanged = snapshot => {
      if (!snapshot.exists())
        return

      /** @type {ForumPostComments | ''} */
      const data = snapshot.val()

      if (data === '')
        return

      setComments(data)
    }

    commentsRef.on('value', onCommentsChanged)
    //--------

    return () => {
      //connection listener teardown
      unsubscribe()
      //comment section changes listener teardown
      commentsRef.off('value', onCommentsChanged)
    }
  }, [])

  /** @param {string} id */
  const openBottomSheet = id => {
    setPostedId(id)
    setBottomSheetVisible(true)

    bottomSheetRef.current?.expand()
  }

  const closeBottomSheet = () => {
    setBottomSheetVisible(false)

    bottomSheetRef.current?.close()
  }

  const sortedComments = Object.keys(comments)
    .map(commentId => ({
      id: commentId,
      ...comments[commentId],
    }))
    .sort((a, b) => b.commentDate - a.commentDate)

  // Fungsi untuk mengirim komentar ke Firebase
  const handleSendComment = async () => {
    if (!isConnected)
      return Alert.alert('Tidak ada koneksi internet', 'Coba lagi nanti.')

    if (!user)
      return Alert.alert('Tidak ada koneksi internet', 'Coba lagi nanti.\n\n(kode: NSR)')

    if (commentText.trim().length < 1)
      return

    const path = replyingTo &&
      `forum/post/${post.id}/comments/${replyingTo.commentId}/replies` ||
      `forum/post/${post.id}/comments`
    const commentRef = database().ref(path).push()

    const newComment = {
      userId: user.userId,
      fullName: user.fullName,
      value: commentText,
      userProfile: user.userProfile,
      likes: 0,
      commentDate: Date.now(),
    }

    try {
      await commentRef.set(newComment)
    } catch (error) {
      if (!(error instanceof Error)) {
        console.error('[Forum/DetailStatus] handleSendComment: failed sending comment! unknown error:', String(error))
        return
      }

      console.error('[Forum/DetailStatus] handleSendComment: failed sending comment! error:', error.message)
      console.trace('[Forum/DetailStatus] handleSendComment: error trace:', error.stack)
    }

    setCommentText('')
    setReplyingTo(null)
  }

  /** @param {string} postId */
  async function generateLink(postId) {
    console.log('[Forum/DetailStatus] generateLink: called with postId:', postId)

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
        console.error('[Forum/DetailStatus] generateLink: failed! unknown error:', error)
        return
      }

      console.error('[Forum/DetailStatus] generateLink: failed! error message:', error.message)
      console.trace('[Forum/DetailStatus] generateLink: failed! stack:', error.stack)
    }
  }

  /** @param {string} postId */
  const handleSharePost = async postId => {
    console.log('[Forum/DetailStatus] handleSharePost: called with postId:', postId)

    const link = await generateLink(postId)
    if (!link) {
      console.error('[Forum/DetailStatus] handleSharePost: failed generating link! discontinuing execution')
      return
    }

    Share.open({
      title: 'Coba liat ini yang qt share!',
      message: `Coba liat ini yang qt share di aplikasi Manado Post: ${link}`,
    })
      .then(res => console.log('[Forum/DetailStatus] handleSharePost: share success!', res))
      .catch(err => console.error('[Forum/DetailStatus] handleSharePost: share failed!', err))
  }

  /** @param {string} postId */
  const canVote = postId => {
    const currentTime = Date.now()
    const lastTime = lastVoteTime[postId] || 0
    const delay = 2000 // Jeda 2 detik

    return currentTime - lastTime > delay
  }

  /**
   * @param {string} id 
   * @param {number} upvotes 
   * @param {number} downvotes 
   * @param {boolean} isUpvoted 
   * @param {boolean} isDownvoted 
   */
  const handleUpvote = async (
    id,
    upvotes,
    downvotes,
    isUpvoted,
    isDownvoted,
  ) => {
    if (!canVote(id)) return // Jika belum lewat 2 detik, tidak bisa vote

    setLastVoteTime(prev => ({ ...prev, [id]: Date.now() }))

    const newUpvoteStatus = !isUpvoted

    await database().ref(`forum/post/${id}`).update({
      upVote: database.ServerValue.increment(newUpvoteStatus ? 1 : -1),
      ...(isDownvoted && { downVote: database.ServerValue.increment(-1) })
    })

    await AsyncStorage.setItem(`card_${id}_isUpvoted`, newUpvoteStatus ? 'true' : 'false')

    if (newUpvoteStatus)
      await AsyncStorage.setItem(`card_${id}_isDownvoted`, 'false')

    setPost(prevPost => ({
      ...prevPost,
      isUpvoted: newUpvoteStatus,
      isDownvoted: false,
      upVote: prevPost.upVote + (newUpvoteStatus ? 1 : -1),
      downVote: prevPost.isDownvoted ? prevPost.downVote - 1 : prevPost.downVote,
    }))
  }

  /**
   * @param {string} id 
   * @param {number} downvotes 
   * @param {number} upvotes 
   * @param {boolean} isDownvoted 
   * @param {boolean} isUpvoted
   */
  const handleDownvote = async (
    id,
    downvotes,
    upvotes,
    isDownvoted,
    isUpvoted,
  ) => {
    if (!canVote(id))
      return // Jika belum lewat 2 detik, tidak bisa vote

    setLastVoteTime(prev => ({ ...prev, [id]: Date.now() }))

    const newDownvoteStatus = !isDownvoted

    await database().ref(`forum/post/${id}`).update({
      downVote: database.ServerValue.increment(newDownvoteStatus ? 1 : -1),
      ...(isUpvoted && { downVote: database.ServerValue.increment(-1) })
    })

    await AsyncStorage.setItem(`card_${id}_isDownvoted`, newDownvoteStatus ? 'true' : 'false')

    if (newDownvoteStatus)
      await AsyncStorage.setItem(`card_${id}_isUpvoted`, 'false')

    setPost(prevPost => ({
      ...prevPost,
      isDownvoted: newDownvoteStatus,
      isUpvoted: false,
      downVote: prevPost.downVote + (newDownvoteStatus ? 1 : -1),
      upVote: prevPost.isUpvoted ? prevPost.upVote - 1 : prevPost.upVote,
    }))
  }

  /** @param {ForumPostExtra} p */
  const handleDeletePost = p => {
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
              // Hapus postingan dari database
              await database()
                .ref(`forum/post/${p.id}`)
                .remove();

              navigation.goBack()
            } catch (error) {
              console.error('Error deleting post:', error);
            }
          },
        },
      ]
    );
  }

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

  /** @param {ForumPostExtra} post */
  const handleShowReportSheet = post => {
    console.log('[Forum/DetailStatus] handleShowReportSheet: called with postId:', post.id)

    openBottomSheet(post.id)
  };

  return <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaView>
      <View style={styles.container}>

        <View style={styles.headerContainer}>
          <View style={styles.backButtonStyle}>
            <TouchableOpacity onPress={() => navigation.navigate('HomeTab', { screen: 'Forum', params: { refresh: true } })}>
              <IcBackBlue />
            </TouchableOpacity>
          </View>
          <Text style={styles.textPostingan}>Postingan</Text>
        </View>

        <ScrollView style={{ flex: 1 }}>
          <View style={styles.cardStyle}>
            {post && <Card
              key={post.id}
              post={post}
              posterProfilePicUrl={post.userPhoto}
              isPostMine={post.userId === user.userId}
              canVote={isConnected || undefined}
              onShareButtonPressed={p => handleSharePost(p.id)}
              onDownvotePressed={p => handleDownvote(p.id, p.upVote, p.downVote, p.isUpvoted, p.isDownvoted)}
              onUpvotePressed={p => handleUpvote(p.id, p.upVote, p.downVote, p.isUpvoted, p.isDownvoted)}
              onDeletePostConfirm={p => handleDeletePost(p)}
              totalComments={countTotalComments(post.comments)}
              squareAspectRatio={false}
              onReportButtonPressed={handleShowReportSheet}
            />}

          </View>
          <Text style={styles.komentarTitle}>Komentar</Text>

          {sortedComments.length > 0 ? sortedComments.map(comment =>
            <Comment
              key={comment.id}
              postId={post.id}
              commentId={comment.id}
              userId={user.userId}
              username={comment.fullName}
              value={comment.value}
              userProfile={comment.userProfile}
              onReplyPress={(commentId, username) => setReplyingTo({ commentId, username })}
              commentDate={comment.commentDate}
              replies={comment.replies} // Tambahkan balasan
              connection={isConnected}
            />
          )
            :
            <Text style={styles.noCommentText}>Belum ada komentar.</Text>
          }
        </ScrollView>

        {isBottomSheetVisible && (
          <BottomSheet
            ref={bottomSheetRef}
            index={0}
            snapPoints={snapPoints}
            enablePanDownToClose={true}
            onClose={() => setBottomSheetVisible(false)}>
            <ReportBottomSheet onClose={closeBottomSheet} postedId={postedId} />
          </BottomSheet>
        )}

        <View style={styles.inputContainer}>
          <TextInput
            placeholder={
              replyingTo
                ? `Membalas ${replyingTo.username}...`
                : 'Masukkan komentar anda...'
            }
            style={{ ...styles.commentInput, color: '#000' }}
            placeholderTextColor='#666'
            multiline={true} // Mengizinkan multi-baris
            value={commentText}
            onChangeText={text => setCommentText(text)}
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleSendComment}
            disabled={commentText.length === 0}>
            {commentText.length === 0 ? (
              <IcSend style={styles.sendIcon} />
            ) :
              <IcSendFix style={styles.sendIcon} />
            }
          </TouchableOpacity>
        </View>
      </View>

    </SafeAreaView>
  </GestureHandlerRootView>
}

export default DetailStatus

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    height: '100%',
  },
  headerContainer: {
    flexDirection: 'row',
    width: '100%',
    height: 72,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backButtonStyle: {
    right: 10,
  },
  textPostingan: {
    fontSize: 24,
    fontFamily: 'NotoSerifGeorgian-Bold',
    color: '#00599B',
    bottom: 3,
  },
  cardStyle: {
  },
  komentarTitle: {
    fontSize: 20,
    color: '#373737',
    fontFamily: 'Inter-Bold',
    marginLeft: 15,
    marginTop: 14,
  },
  noCommentText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
  commentInput: {
    flex: 1,
    height: 50,
    paddingHorizontal: 15,
    paddingRight: 50,
    backgroundColor: '#F1F2F6',
    borderRadius: 16,
    borderColor: '#66686A',
    marginHorizontal: 5,
    flexWrap: 'wrap',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopColor: '#66686A',
    borderTopWidth: 0.2,
    paddingHorizontal: 5,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
  },
  sendButton: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  sendIcon: {
    width: 24,
    height: 24,
  },
})
