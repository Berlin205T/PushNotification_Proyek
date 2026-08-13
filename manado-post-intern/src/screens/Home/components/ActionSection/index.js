// @ts-check
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Image, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { IMGForYou, IMGGaming1, IMGLottery, IMGRowAds, IMGVideo, theme, } from '../../../../assets';
import { TextInter } from '../../../../components';
import CardSmallPlaceholder from '../SkeletonPlaceholder/CardSmallPlaceholder';
/** @typedef {import('../../../../utils/checkUserPreferences').MPUserPreferences} MPUserPreferences */
/** @typedef {import('@react-navigation/native').NavigationProp<import('../..').HomeBottomTabRouteParams>} HomeBottomTabRouteProps */

/** 
 * @param {{
 * parentNav: import('@react-navigation/native').NavigationProp<import('@react-navigation/native').ParamListBase>, 
 * preferences: MPUserPreferences | undefined,
 * }} Props 
 */
const ActionSection = ({ parentNav, preferences }) => {
  const navigation = parentNav

  // if (!preferences) {
  //   // Show skeleton placeholder when preferences are still loading
  //   return (
  //     <View style={styles.actionContainer}>
  //       {[...Array(4)].map((_, index) => (
  //         <View key={index} style={styles.action}>
  //           <CardSmallPlaceholder />
  //         </View>
  //       ))}
  //     </View>
  //   );
  // }

  return (
    <View style={styles.actionContainer}>
      {/* // iOs--FeatureDisable */}
      {/* {Platform.OS !== 'ios' &&
        <Pressable
          style={styles.action}
          onPress={() => navigation.getParent()?.navigate('Marketplace')}>
          <View style={styles.square}>
            <Image style={styles.rowAdsImage} source={IMGRowAds} />
          </View>
          <TextInter style={styles.actionLabel}>Iklan Baris</TextInter>
        </Pressable>} */}

      {/* // iOs--FeatureDisable */}
      {Platform.OS !== 'ios' &&
        <Pressable
          style={styles.action}
          onPress={() => navigation.navigate('Subscription')}>
          <View style={styles.square}>
            <Image style={styles.lotteryImage} source={IMGLottery} />
          </View>
          <TextInter style={styles.actionLabel}>Undian</TextInter>
        </Pressable>}

      <Pressable
        style={styles.action}
        onPress={() =>
          Linking.openURL('https://www.youtube.com/@ManadoPostID')
        }>
        <View style={styles.square}>
          <Image style={styles.videoImage} source={IMGVideo} />
        </View>
        <TextInter style={styles.actionLabel}>MPVision</TextInter>
      </Pressable>

      {/* <Pressable
        style={styles.action}
        onPress={() => navigation.getParent()?.navigate('WriteNews')}>
        <View style={styles.square}>
          <Image style={styles.forYouImage} source={IMGForYou} />
        </View>
        <TextInter style={styles.actionLabel}>Tulis Berita</TextInter>
      </Pressable> */}

      <Pressable
        style={styles.action}
        onPress={() => navigation.navigate('GamingHub')}>
        <View style={styles.square}>
          <Image style={styles.lotteryImage} source={IMGGaming1} />
        </View>
        <TextInter style={styles.actionLabel}>Pusat Permainan</TextInter>
      </Pressable>
    </View>
  );
};

export default ActionSection;

const styles = StyleSheet.create({
  actionContainer: {
    backgroundColor: theme.colors.white,
    width: '100%',
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: '5%',
    marginBottom: 24,
  },
  action: {
    alignItems: 'center',
    height: 75,
    width: 60,
    justifyContent: 'space-between',
  },
  square: {
    width: 50,
    height: 50,
    borderRadius: 11,
    backgroundColor: theme.colors.skyBlue,
  },
  rowAdsImage: {
    width: 54,
    height: 56,
    position: 'absolute',
    bottom: 0,
  },
  lotteryImage: {
    width: 52,
    height: 56,
    position: 'absolute',
    bottom: 0,
  },
  videoImage: {
    width: 61,
    height: 55,
    position: 'absolute',
    bottom: -2,
    left: -5,
  },
  forYouImage: {
    width: 46,
    height: 52,
    position: 'absolute',
    bottom: 0,
    left: 2,
  },
  actionLabel: {
    fontSize: 10,
    fontFamily: theme.fonts.inter.medium,
    color: theme.colors.grey1,
    textAlign: 'center',
  },
});
