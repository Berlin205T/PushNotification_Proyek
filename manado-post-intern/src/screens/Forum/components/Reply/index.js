
// @ts-check
/* eslint-disable prettier/prettier */
import AsyncStorage from '@react-native-async-storage/async-storage'
import database from '@react-native-firebase/database' // Firebase Realtime Database
import React, { useEffect, useState } from 'react'
import { Image, StyleSheet, Text, View } from 'react-native'
import { TouchableOpacity } from 'react-native-gesture-handler'
import { Gap } from '../../../../components'
import { getTimeAgo } from '../../../../utils'

/**
 * @param {{
 *  postId: string,
 *  userId: string,
 *  replyId: string,
 *  replyValue: string,
 *  username: string,
 *  replyDate: number,
 *  userProfile: string,
 *  commentId: string,
 * }} Props
 */
const Reply = ({
  postId,
  userId,
  replyId,
  replyValue,
  username,
  replyDate,
  userProfile,
  commentId,
}) => {
  const [liked, setLiked] = useState(false)
  const [likesCount, setLikesCount] = useState(0)
  const [isButtonDisabled, setIsButtonDisabled] = useState(false) // State untuk mengelola status tombol

  // Key untuk menyimpan status liked di AsyncStorage berdasarkan commentId dan userId
  const storageKey = `liked_${replyId}_${userId}`

  // Mendapatkan status like dari database saat pertama kali render
  useEffect(() => {
    const getLikedStatus = async () => {
      try {
        const savedLikedStatus = await AsyncStorage.getItem(storageKey)

        if (savedLikedStatus !== null)
          setLiked(JSON.parse(savedLikedStatus))

        // Ambil jumlah likes dari Realtime Database berdasarkan commentId
        const likesRef = database().ref(`forum/post/${postId}/comments/${commentId}/replies/${replyId}/likes`)
        
        likesRef.once('value', snapshot => {
          const count = snapshot.val() || 0

          setLikesCount(count)
        })
      } catch (error) {
        if (!(error instanceof Error)) {
          console.error('[Forum/component/Reply] getLikedStatus: unknown error:', String(error))
          return
        }

        console.error('[Forum/component/Reply] getLikedStatus: error:', error.message, '\nstacktrace:', error.stack)
      }
    }

    getLikedStatus()
  }, [storageKey, commentId, postId, replyId])

  // Fungsi untuk meng-handle like/unlike
  const handleLikePress = async () => {
    if (isButtonDisabled)
      return

    setIsButtonDisabled(true)
    
    const newLikedStatus = !liked
    setLiked(newLikedStatus)

    try {
      await AsyncStorage.setItem(storageKey, JSON.stringify(newLikedStatus))

      const commentLikesRef = database().ref(
        `forum/post/${postId}/comments/${commentId}/replies/${replyId}/likes`,
      )
      const userLikeRef = database().ref(
        `users/${userId}/likedReply/${replyId}`,
      )

      if (newLikedStatus) {
        // Jika di-like, tambahkan 1 like untuk commentId ini
        commentLikesRef.transaction(currentLikes => (currentLikes || 0) + 1)
        
        await userLikeRef.set(true) // Tandai bahwa user sudah like komentar ini
      } else {
        // Jika di-unlike, kurangi 1 like untuk commentId ini
        commentLikesRef.transaction(currentLikes => (currentLikes || 0) - 1)
        
        await userLikeRef.remove() // Hapus status like dari user untuk commentId ini
      }
    } catch (error) {
      if (!(error instanceof Error)) {
        console.error('[Forum/component/Reply] handleLikePress: unknown error:', String(error))
        return
      }

      console.error('[Forum/component/Reply] handleLikePress: error:', error.message, '\nstacktrace:', error.stack)
    }
    setTimeout(() => {
      setIsButtonDisabled(false)
    }, 2000)
  }

  return (
    <View>
      <View style={styles.commentContainer}>
        <View style={styles.imageContainer}>
          <Image source={{ uri: userProfile }} style={styles.imageStyling} />
        </View>

        <View style={styles.contentContainer}>
          <View style={styles.username}>
            <Text style={styles.usernameStyle}>{username}</Text>
            {/* <View style={styles.warningStyle}>
              <TouchableOpacity>
                <IcWarning />
              </TouchableOpacity>
            </View> */}
          </View>
          <Text style={styles.commentValue}>{replyValue}</Text>
        </View>

      </View>

      <View style={styles.userResponse}>
        <Text style={styles.commentHours}>{getTimeAgo(replyDate)}</Text>
        
        <TouchableOpacity onPress={handleLikePress}>
          <Text style={[styles.likeButton, liked && styles.liked]}>
            {liked ? `Suka(${likesCount})` : 'Suka'}
          </Text>
        </TouchableOpacity>
      </View>
      
      <Gap height={5} />
    </View>
  )
}

export default Reply

const styles = StyleSheet.create({
  commentContainer: {
    top: 10,
    left: 68,
    width: 395,
    flexDirection: 'row',
    bottom: 10,
  },
  imageContainer: {
    width: 36,
    height: 36,
  },
  imageStyling: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    marginLeft: 17,
    top: 10,
  },
  contentContainer: {
    width: '52%',
    paddingBottom: 10,
    backgroundColor: '#F1F2F6',
    borderRadius: 8,
    marginLeft: 30,
    top: 10,
  },
  username: {
    flexDirection: 'row',
    top: 4,
  },
  usernameStyle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    color: '#373737',
    left: 10,
  },
  warningStyle: {
    position: 'absolute',
    right: 6,
  },
  commentValue: {
    width: '90%',
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#373737',
    left: 10,
    top: 5,
  },
  userResponse: {
    flexDirection: 'row',
    left: 150,
    top: 20,
  },
  commentHours: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  likeButton: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    marginLeft: 19,
  },
  replyButton: {
    marginLeft: 19,
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  liked: {
    color: '#39A5E1', // Warna berubah menjadi biru saat "liked"
  },
})
