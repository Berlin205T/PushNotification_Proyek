// @ts-check
import database from '@react-native-firebase/database';
import storage from '@react-native-firebase/storage';
import React, { useContext, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, ToastAndroid, TouchableOpacity, View, } from 'react-native';
import ImageCropPicker from 'react-native-image-crop-picker';
import { IcChevronLeft, IcEdit, theme } from '../../assets';
import { Button, ChevroletBackButton, Gap, TextInter } from '../../components';
import { AuthContext } from '../../context/AuthContext';
import { screenHeightPercentage } from '../../utils';
import { TextInput } from './components';
import { SafeAreaView } from 'react-native-safe-area-context';

/** @type {(...args: any[]) => void} */
const log = (...args) => { if (__DEV__) console.log('[Profile]', ...args) }
/** @type {(...args: any[]) => void} */
const logerr = (...args) => { if (__DEV__) console.error('[Profile]', ...args) }
/** @type {(...args: any[]) => void} */
const warn = (...args) => { if (__DEV__) console.warn('[Profile]', ...args) }

/**
 * @param {{
 *  user: {
 *    photo: string | undefined;
 *    ktpUri: string | undefined;
 *    phoneNumber: string | undefined;
 *  },
 *  onPress: () => void,
 * }} Param
 */
const KtpField = ({ user, onPress }) => {
  return (
    <View>
      <TextInter style={styles.label}>
        KTP{' '}
        <TextInter style={[styles.label, { color: theme.colors.errorRed }]}>
          *dipelukan jika ingin menulis berita
        </TextInter>
      </TextInter>
      <Gap height={4} />
      <View
        style={{
          backgroundColor: theme.colors.white2,
          height: 150,
          borderRadius: 10,
          overflow: 'hidden',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
        <Image
          source={{ uri: user?.ktpUri }}
          style={{ resizeMode: 'contain', width: '100%', height: '100%' }}
        />
        <TouchableOpacity
          onPress={onPress}
          style={{
            backgroundColor: theme.colors.MPWhite,
            position: 'absolute',
            padding: 5,
            borderRadius: 7,
          }}>
          <Text style={{ color: 'black' }}>Chose</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const Profile = () => {
  const { mpUser } = useContext(AuthContext);

  // EDIT ONLY ALLOWED FOR THIS PAYLOAD
  const [newPayload, setNewPayload] = useState({
    fullName: mpUser?.fullName,
    photo: mpUser?.photo,
    ktpUri: mpUser?.ktpUri,
    phoneNumber: mpUser?.phoneNumber && mpUser.phoneNumber !== "+62undefined"
      ? mpUser.phoneNumber.replace(/^(?:\+62|62)0?|^0/, '')
      : '--------',
  });

  /** @param {string | undefined} uri */
  const handleImageUpload = async uri => {
    log('handleImageUpload: called with:', uri);

    if (!uri) {
      warn('handleImageUpload: called with empty data, cancelling')
      return null;
    }

    const fileName = uri.split('/').pop();
    const photoRef = storage().ref(`/images/users/${mpUser?.uid}/${fileName}`);

    try {
      await photoRef.putFile(uri);
      return await photoRef.getDownloadURL();
    } catch (error) {
      if (!(error instanceof Error)) {
        logerr('handleImageUpload: unknown error:', error)
        throw new Error(`Unknown Error! ${String(error)}`)
      }

      throw new Error(`handleImageUpload: error message: ${error.message}, stack: ${error.stack}`)
    }
  };

  const handleImageSelect = async () => {
    try {
      const res = await ImageCropPicker.openPicker({
        mediaType: 'photo',
        multiple: false,
        //i've tried uploading my 13MP random photo which were about 4000x3000 
        //pixels to use as my profile picture, and IT WORKED! LOL
        //
        //this is bad, because this means that just to render the small image 
        //circle of our photo profile, the app needs to waste user internet quota 
        //and bandwidth to download a very big file and also waste the phone's
        //CPU/RAM/GPU resources to load that 13MP photo and then shrink it to 
        //the small window circle to be rendered as profile picture.
        //and this happens EVERYTIME a user saw any comment on the Forum screen 
        //because the comment shows the user name and profile pic.
        //
        //so to prevent wasteful resources bogging down the app and the user's 
        //internet, we limit the size of the profile pic to be uploaded to just
        //75% of 512 pixels.
        width: 384, height: 384,
        compressImageMaxWidth: 384,
        compressImageMaxHeight: 384,
        compressImageQuality: 0.5,
      });
      return res.path;
    } catch (error) {
      if (!(error instanceof Error)) {
        logerr('handleImageSelect: unknown error', error);
        return null;
      }

      logerr('handleImageSelect: error:', error.message);
      console.trace('handleImageSelect: error stacktrace', error.stack);
      return null;
    }
  };

  const handleSave = async () => {
    const userRef = database().ref(`/users/${mpUser?.uid}/`);

    try {
      let payload = { ...newPayload };

      if (payload?.photo !== mpUser?.photo) {
        const photUri = await handleImageUpload(newPayload?.photo);
        payload.photo = photUri || undefined;
      }

      if (payload?.ktpUri !== mpUser?.ktpUri) {
        const ktpUri = await handleImageUpload(newPayload?.ktpUri);
        payload.ktpUri = ktpUri || undefined;
      }

      payload.phoneNumber = `+62${payload.phoneNumber}`;

      // save to database
      await userRef.update(payload);
      if (Platform.OS === 'android')
        ToastAndroid.show('Data berhasil disimpan', ToastAndroid.SHORT);
    } catch (error) {
      log(error);
    }
  };

  return <SafeAreaView style={styles.container}>
    <View style={styles.headerContainer}>
      <ChevroletBackButton />
      <TextInter style={styles.headerLabel}>Edit Profile</TextInter>
      <View style={styles.none}>
        <IcChevronLeft />
      </View>
    </View>

    <Gap height={33} />

    <View style={styles.profilePictureSection}>
      <Image style={styles.image} source={{ uri: newPayload?.photo }} />
      <Pressable
        style={styles.editButton}
        onPress={() =>
          handleImageSelect().then(res => {
            if (!res)
              return;

            setNewPayload({ ...newPayload, photo: res });
          })
        }>
        <IcEdit />
      </Pressable>
    </View>

    <View style={styles.inputSection}>
      <TextInput label="Nama"
        value={newPayload?.fullName || ''}
        editable={true}
        setValue={value => setNewPayload({ ...newPayload, fullName: value })}
      />
      <TextInput label="Email" value={mpUser?.email || ''} editable={false} />
      <TextInput
        editable={true}
        label="Nomor HP"
        value={newPayload?.phoneNumber || ''}
        setValue={value => setNewPayload({ ...newPayload, phoneNumber: value })}
      />
      {/* <Password
          oldPassword={oldPassword}
          setOldPassword={setOldPassword}
          newPassword={newPassword}
          setNewPassword={setNewPassword}
        /> */}
      {/* <KtpField
        user={newPayload}
        onPress={() =>
          handleImageSelect().then(res => {
            if (!res)
              return;

            setNewPayload({ ...newPayload, ktpUri: res });
          })
        }
      /> */}
    </View>
    <View style={styles.saveButtonContainer}>
      <Button label="Simpan" onPress={handleSave} />
    </View>
  </SafeAreaView>
};

export default Profile;

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.white,
    paddingHorizontal: 38,
    paddingTop: 25,
    flex: 1,
  },
  none: {
    opacity: 0,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerLabel: {
    fontFamily: 'Roboto',
    fontSize: 24,
    color: theme.colors.MPGrey2,
    fontWeight: '700',
  },
  profilePictureSection: {
    width: '100%',
    alignItems: 'center',
  },
  image: {
    width: 75,
    height: 75,
    borderRadius: 100,
    backgroundColor: 'rgba(0, 0, 0, 0.05)'
  },
  editButton: {
    width: 26,
    height: 26,
    backgroundColor: theme.colors.MPGrey2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    top: -14,
  },
  inputSection: {
    flex: 1,
  },
  saveButtonContainer: {
    bottom: screenHeightPercentage('5%'),
  },
  label: {
    fontSize: 14,
    fontFamily: theme.fonts.inter.regular,
    color: theme.colors.grey1,
  },
});
