// @ts-check
/* eslint-disable prettier/prettier */
import NetInfo from '@react-native-community/netinfo'; // Import NetInfo
import auth from '@react-native-firebase/auth';
import database from '@react-native-firebase/database';
import storage from '@react-native-firebase/storage';
import { useNavigation } from '@react-navigation/native';
import { useContext, useEffect, useState } from 'react';
import { Alert, Animated, Dimensions, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IMGSpinner } from '../../../assets';
import { AuthContext } from '../../../context/AuthContext';
import {
  IcBackBlue,
  IcClose,
  IcComments,
  IcDownvote,
  IcShare,
  IcUploadGrey,
  IcUpvote,
  IcWarning,
  IMGprofile
} from '../assets';
import Dropdown from '../components/Dropdown';

const screenWidth = Dimensions.get('window').width;
const categories = [
  { value: "Umum", label: "Umum" },
  { value: "Kecelakaan", label: "Kecelakaan" },
  { value: "Gangguan Fasilitas", label: "Gangguan Fasilitas" },
];

const CreateStatus = () => {
  const insets = useSafeAreaInsets();
  const { mpUser } = useContext(AuthContext);
  const currentUser = auth().currentUser;

  const navigation = useNavigation();
  const [statusText, setStatusText] = useState('');
  const [imageUri, setImageUri] = useState(/** @type {string | undefined} */(undefined));
  const [isPosting, setIsPosting] = useState(false); // State to prevent spamming
  const [isConnected, setIsConnected] = useState(/** @type {boolean | null} */(true));

  const userId = mpUser?.uid ?? currentUser?.uid ?? null;
  const fullName = mpUser?.fullName ?? currentUser?.displayName ?? '';
  const profileImageUrl = mpUser?.photo ?? currentUser?.photoURL ?? null;

  // State untuk melacak tema dari perangkat user
  const theme = useColorScheme();
  const isDarkMode = theme === 'dark';

  const [selectedCategory, setSelectedCategory] = useState(/** @type {string | null} */(null));

  const spinnerVal = new Animated.Value(0);
  const spin = spinnerVal.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  useEffect(() => {
    // Subscribe to network status updates
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isPosting)
      return spinnerVal.stopAnimation();

    Animated.loop(
      Animated.timing(spinnerVal, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      })
    ).start();

    return () => {
      spinnerVal.stopAnimation();
    }
  }, [isPosting]);

  /** @param {string} text */
  const handleTextChange = text => {
    if (text.length <= 280) {
      setStatusText(text);
    }
  };

  const handleImagePick = () => {
    /** @type {import('react-native-image-picker').ImageLibraryOptions} */
    const options = {
      mediaType: 'photo',
      //reduce the picture quality a little bit to keep
      //the file size small when sending it to the server
      //and also when it's being downloaded en masse by
      //users
      // - timo
      quality: 0.7,
      //smartphone cameras nowadays shoots up to 106MP, this
      //is a problem because it makes the file size bigger
      //and reporter with potentially bad internet might
      //fail to upload important news/report, app users also
      //might fail to load important pictures of the report
      //if their internet is also bad.
      //
      //therefore to reduce the failure potential, we limit 
      //the maximum resolution of an image to Full HD, we 
      //assumed this is enough resolution/clarity to convey 
      //important information on the picture. This also 
      //makes file upload faster and less data needed to
      //download the pictures because the file size is smaller.
      // - timo
      maxWidth: 1920, maxHeight: 1080,
    };

    launchImageLibrary(options, response => {
      if (response.didCancel) {
        console.warn('[Forum/CreateStatus] handleImagePick: cancelled by user')
        return;
      }

      if (response.errorCode) {
        console.error('[Forum/CreateStatus] handleImagePick: errorcode:',
          response.errorCode, 'message:', response.errorMessage);
        return;
      }

      if (!response.assets) {
        console.error('[Forum/CreateStatus] handleImagePick: user picked something ' +
          'but callback returned undefined');
        return;
      }

      if (response.assets.length < 1) {
        console.error('[Forum/CreateStatus] handleImagePick: user picked something ' +
          'but callback returned empty asset array');
        return;
      }

      setImageUri(response.assets[0].uri);
    });
  };

  const handlePostStatus = async () => {
    if (isPosting) {
      return;
    } // Prevent multiple clicks

    setIsPosting(true); // Disable the button

    if (!userId) {
      Alert.alert('Error', 'User is not authenticated');
      setIsPosting(false); // Re-enable the button
      return;
    }

    if (!selectedCategory) {
      Alert.alert('Error', 'Tolong pilih kategori sebelum mengirim postingan');
      setIsPosting(false);
      return;
    }

    const postId = database().ref().child('forum/post').push().key;
    let imageUrl = '';
    if (imageUri) {
      const imageRef = storage().ref(`images/posts/${postId}`);
      try {
        await imageRef.putFile(imageUri);
        imageUrl = await imageRef.getDownloadURL();
      } catch (error) {
        Alert.alert('Error', 'Failed to upload image.');
        console.error('Image upload error:', error);
        setIsPosting(false); // Re-enable the button
        return;
      }
    }
    const createDate = new Date().toISOString();

    /** @type {import('../StatusTimeline').ForumPost} */
    const postData = {
      caption: statusText,
      downVote: 0,
      upVote: 0,
      image: imageUrl,
      owner: fullName,
      userId: userId,
      type: imageUri ? 'photo' : 'noPhoto',
      userPhoto: profileImageUrl || '',
      postDate: Date.now(),
      totalComments: 0,
      comments: '',
      createDate: createDate,
      category: selectedCategory,
      userEmail: mpUser?.email,
      customProperties: {}
    };

    try {
      await database().ref(`forum/post/${postId}`).set(postData);
      Alert.alert('Success', 'Your status has been posted!');

      setTimeout(() => {
        setIsPosting(false); // Re-enable the button after 2 seconds
        navigation.goBack();
      }, 2000); // 2 seconds delay
    } catch (error) {
      Alert.alert('Error', 'There was an error posting your status.');

      console.error('Error posting status:', error);
      setIsPosting(false); // Re-enable the button
    }
  };

  /** @param {number} timestamp */
  const getTimeAgo = timestamp => {
    const now = Date.now();
    const timeDifference = now - timestamp;

    const minutes = Math.floor(timeDifference / (1000 * 60));
    const hours = Math.floor(timeDifference / (1000 * 60 * 60));
    const days = Math.floor(timeDifference / (1000 * 60 * 60 * 24));

    if (minutes < 60) {
      return `${minutes} menit yang lalu`;
    } else if (hours < 24) {
      return `${hours} jam yang lalu`;
    } else {
      return `${days} hari yang lalu`;
    }
  };

  // Fungsi untuk override text color pada text input jika dark mode tidak berhasil di apply
  const textInputStyle = {
    ...styles.textInputStyle,
    color: isDarkMode ? '#000' : '#000',
  };

  // Fungsi untuk memastikan text pada input placeholder tetap terlihat jika darkmode gagal
  const placeholderTextColor = isDarkMode ? '#666' : '#666';

  return <View style={[styles.container, { paddingTop: insets.top }]}>
    <View style={styles.headerContainer}>
      <View style={styles.backButton}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <IcBackBlue width={36} height={36} />
        </TouchableOpacity>
      </View>
      <Text style={styles.headerText}>Buat Status</Text>
      <View style={{ flex: 1 }} />
      <TouchableOpacity
        onPress={handlePostStatus}
        disabled={isPosting || !isConnected || !statusText.trim()} // Disable jika isPosting, tidak terhubung, atau statusText kosong
      >
        <View
          style={[
            styles.postButton,
            {
              backgroundColor:
                isConnected && statusText.trim() && !isPosting ? '#00599B' : '#A9A9A9', // Ubah warna tombol berdasarkan status koneksi dan teks
            },
          ]}>
          <Text style={styles.postTextStyle}>Post</Text>
        </View>
      </TouchableOpacity>
    </View>
    <ScrollView style={styles.createSection}>
      <View style={styles.userInformation}>
        <View style={styles.userProfile}>
          {/* Render profile picture from Firebase Authentication */}
          {profileImageUrl ? (
            <Image
              style={styles.profileImage}
              source={{ uri: profileImageUrl }}
            />
          ) : (
            <Image style={styles.profileImage} source={IMGprofile} /> // Default image
          )}
        </View>
        <View style={styles.usernameCategoryStyle}>
          <Text style={styles.usernameStyle}>{fullName}</Text>
          {/* <View style={styles.categoryStyle}>
              <TouchableOpacity style={styles.categoryStyle}>
                <Text style={styles.textCategoryStyle}>Kategori</Text>
                <Gap width={5} />
                <IcDropdown style={styles.dropdownIcon} />
              </TouchableOpacity>
            </View> */}
          <Dropdown
            style={styles.dropdown}
            placeholderStyle={{ color: 'gray' }}
            selectedTextStyle={{ color: 'black' }}
            itemTextStyle={{ color: 'black' }}
            data={categories}
            onChange={(item) => {
              setSelectedCategory(item.value);
              console.log('Selected Category:', item.value); // remove after feature finish
            }}
            placeholder="Pilih Kategori"
            labelField="label"
            valueField="value"
          />
        </View>
      </View>
      <View style={styles.captionInputSection}>
        <TextInput
          placeholder="Apa yang terjadi?"
          placeholderTextColor={placeholderTextColor}
          style={textInputStyle}
          multiline={true}
          textAlignVertical="top"
          value={statusText}
          onChangeText={handleTextChange}
        />
        <Text style={styles.characterCount}>{statusText.length}/280</Text>
      </View>

      <View style={styles.uploadMediaButton}>
        <TouchableOpacity
          style={styles.uploadMediaStyle}
          onPress={handleImagePick}>
          <IcUploadGrey />
          <Text style={styles.textUploadMedia}>Upload Media</Text>
        </TouchableOpacity>
      </View>

      {imageUri && (
        <View key={imageUri} style={styles.imagePreviewContainer}>
          <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          <TouchableOpacity
            style={styles.closeIcon}
            onPress={() => setImageUri(undefined)}>
            <IcClose />
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.previewSection}>
        <Text style={styles.textPreview}>Preview</Text>
        <View
          style={[
            styles.previewCard,
            {
              minHeight: 180, // Ketinggian awal ketika tidak ada gambar atau teks
              paddingBottom: imageUri || statusText ? 20 : 15, // Menambahkan padding bottom jika ada gambar/teks
            },
          ]}>
          {imageUri && (
            <View key={imageUri} style={styles.imagePreviewContainer1}>
              <Image source={{ uri: imageUri }} style={styles.imagePreview1} />
            </View>
          )}
          <View style={styles.userInformationPreview}>
            <View style={styles.userProfilePreview}>
              {profileImageUrl ? (
                <Image
                  style={styles.profileImage}
                  source={{ uri: profileImageUrl }}
                />
              ) : (
                <Image style={styles.profileImage} source={IMGprofile} /> // Default image
              )}
            </View>
            <Text style={styles.userName}>{fullName}</Text>
            <Text style={styles.dash}>-</Text>
            <Text style={styles.userCreatedAt}>{getTimeAgo(Date.now())}</Text>
            <View style={styles.warningIcon}>
              <TouchableOpacity>
                <IcWarning />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.captionPreview}>{statusText}</Text>
          <View style={styles.previewCardFooter}>
            <View style={styles.voteStyle}>
              <IcUpvote />
            </View>
            <View style={styles.voteStyle}>
              <IcDownvote />
            </View>
            <View style={styles.commentContainer}>
              <TouchableOpacity style={styles.commentStyle}>
                <IcComments />
                <Text style={styles.commentTextStyle}>Komentar</Text>
                <Text style={styles.totalComment}>(0)</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.shareButton}>
              <TouchableOpacity>
                <IcShare />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>

    {/* overlay to show when posting the stuff */}
    <View style={{
      backgroundColor: 'rgba(1, 0, 0, 0.5)',
      position: 'absolute',
      width: '100%',
      height: '100%',
      justifyContent: 'center',
      alignItems: 'center',
      display: isPosting ? 'flex' : 'none',
      pointerEvents: isPosting ? 'auto' : 'none', // Prevent interaction when posting
    }}>
      <Animated.Image
        source={IMGSpinner}
        style={{
          width: 50,
          height: 50,
          transform: [{ rotate: spin }],
        }}
        resizeMode="contain"
      />
      <Text style={{
        fontSize: 18,
        fontFamily: 'Inter-Medium',
        fontWeight: 'bold',
        color: 'white',
        marginTop: 10,
        textAlign: 'center',
      }}>
        Sedang mengirim status...
      </Text>
    </View>

  </View>
};

export default CreateStatus;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    width: '100%',
    paddingVertical: 8,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#39A5E1',
  },
  backButton: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 20,
    marginLeft: 8,
    color: '#00599B',
    fontFamily: 'Inter-SemiBold',
  },
  postButton: {
    width: 99,
    height: 35,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00599B',
    borderRadius: 4,
  },
  postTextStyle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
  },
  createSection: {
    paddingTop: 10,
    backgroundColor: '#FFFFFF',
  },
  userInformation: {
    flexDirection: 'row',
  },
  userProfile: {
    marginLeft: 19,
    width: 60,
    height: 60,
    borderRadius: 30,
    // marginLeft: -20,
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  usernameCategoryStyle: {
    marginLeft: 24,
  },
  usernameStyle: {
    fontSize: 21,
    fontFamily: 'Inter-Bold',
    color: 'black',
    marginBottom: 3,
  },
  categoryStyle: {
    width: 115,
    height: 25,
    backgroundColor: '#00599B',
    borderRadius: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textCategoryStyle: {
    fontSize: 15,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginLeft: 15,
  },
  dropdownIcon: {
    position: 'absolute',
    right: 4,
  },
  textInputStyle: {
    width: 380,
    marginTop: 20,
    fontSize: 24,
    marginLeft: 14,
    fontFamily: 'Inter-Medium',
    textAlignVertical: 'top',
  },
  characterCount: {
    marginLeft: 20,
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: 'black',
  },
  uploadMediaStyle: {
    width: '100%',
    height: 67,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#39A5E1',
    borderBottomWidth: 1,
    borderBottomColor: '#39A5E1',
    paddingLeft: 25,
  },
  uploadMediaButton: {
    marginTop: 208,
    width: '100%',
    height: 67,
  },
  textUploadMedia: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    color: '#617D97',
    marginLeft: 11,
  },
  textPreview: {
    fontSize: 22,
    fontFamily: 'Inter-Bold',
    color: '#373737',
    marginLeft: 15,
    marginTop: 16,
    marginBottom: 16,
  },
  previewCard: {
    marginLeft: 8,
    width: screenWidth * 0.95,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginHorizontal: 6,
    marginBottom: 40,
    paddingLeft: 27,
    minHeight: 200,
    paddingBottom: 0,
  },
  previewSection: {
    backgroundColor: '#E7F0F5',
  },
  userInformationPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    flexShrink: 1,
  },
  userProfilePreview: {
    width: 44,
    height: 44,
    borderRadius: 30,
    backgroundColor: 'red',
    // marginLeft: -20,
  },
  profileImagePreview: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  userName: {
    fontSize: 14,
    color: 'black',
    fontWeight: 'bold',
    marginLeft: 12,
    flexShrink: 1,
  },
  dash: {
    marginLeft: 5,
  },
  userCreatedAt: {
    fontSize: 12,
    marginLeft: 5,
  },
  warningIcon: {
    position: 'absolute',
    right: 20,
    width: 24,
    height: 24,
  },
  captionPreview: {
    marginTop: 12,
    width: 343,
    fontSize: 13,
    fontFamily: 'Inter-Light',
    color: 'black',
    flexShrink: 1,
  },
  previewCardFooter: {
    flexDirection: 'row',
    marginTop: 60,
    marginLeft: -10,
    justifyContent: 'flex-start', // Sebarkan elemen
    alignItems: 'center', // Pusatkan elemen secara vertikal
  },
  voteStyle: {
    flexDirection: 'row',
    width: 30,
    height: 30,
    borderWidth: 1,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: '#39A5E1',
    marginLeft: 15,
  },
  commentContainer: {
    width: 132,
    height: 30,
    left: '37%',
    position: 'absolute',
  },
  commentStyle: {
    width: 132,
    height: 30,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 4,
    borderColor: '#39A5E1',
  },
  commentTextStyle: {
    color: '#39A5E1',
    marginHorizontal: 8,
  },
  totalComment: {
    color: '#39A5E1',
  },
  shareButton: {
    position: 'absolute',
    right: 15,
  },
  imagePreviewContainer: {
    alignItems: 'center',
  },
  imagePreview: {
    width: '100%',
    height: 200,
  },
  imagePreviewContainer1: {
    right: 12,
    width: '100%',
    height: 180,
    marginTop: 10,
  },
  imagePreview1: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  closeIcon: {
    marginBottom: -45,
    top: -190, // Jarak dari atas gambar
    left: 170, // Jarak dari kanan gambar
    backgroundColor: 'rgba(0, 0, 0, 0.5)', // Opsional: menambahkan latar belakang transparan
    borderRadius: 15, // Agar ikon close berbentuk bulat
    padding: 5, // Ruang di sekitar ikon
  },
  dropdown: {
    //wasn't defined b4
  },
  captionInputSection: {
    //wasn't defined b4
  }
});
