// @ts-check
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Image, Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { IMGBanner1 } from '../../../assets';
import { } from '../../atoms';
/** @typedef {import('../../../routes').RoutesParam} RoutesParam */

const Banner1 = () => {
  /** @type {import('@react-navigation/native').NavigationProp<RoutesParam>} */
  const navigation = useNavigation();

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => Platform.OS === 'ios' ? null : navigation.navigate('Subscription')}
      style={styles.bannerContainer}>
      <Image style={styles.banner} source={IMGBanner1} />
    </TouchableOpacity>
  );
};

export default Banner1;

const styles = StyleSheet.create({
  bannerContainer: {
    paddingHorizontal: 16,
    marginTop: -25,
  },
  banner: {
    width: '100%',
    height: 130,
    resizeMode: 'contain',
  },
});
