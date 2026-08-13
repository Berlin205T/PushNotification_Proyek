// @ts-check

import { Dimensions, Image, StyleSheet, View } from 'react-native';
import React from 'react';
import { GlowCircle, TextInter } from '../../../../components';
import { IMGMPText, theme } from '../../../../assets';

/** @param {any} props */
const Page = ({ item }) => {
  const width = Dimensions.get('window').width;

  return <View style={[styles.container, { width }]}>
    <View style={styles.topGlowContainer}>
      <GlowCircle />
    </View>

    <View style={{ height: 80 }} />

    <Image source={IMGMPText} style={styles.manadoPostTextLogo} />

    <View style={styles.illustrationContainer}>
      <View style={styles.middleGlowContainer}>
        <GlowCircle />
      </View>

      <View style={{ flex: 1 }}>
        <Image source={item.image} style={styles.illustration} />
      </View>
    </View>

    <View style={styles.detailContainer}>
      <TextInter style={styles.title}>{item.title}</TextInter>

      <TextInter style={styles.subText}>{item.subText}</TextInter>
    </View>
  </View>
};

export default Page;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // justifyContent: 'flex-end',
    alignItems: 'center',
    boxSizing: 'border-box',
  },
  topGlowContainer: {
    position: 'absolute',
    // height: 100,
    top: -200,
    width: '100%',
  },
  manadoPostTextLogo: {
    width: '60%',
    resizeMode: 'contain',
  },
  illustrationContainer: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustration: {
    // backgroundColor: 'red',
    height: '100%',
    // height: 200,
    resizeMode: 'contain',
  },
  middleGlowContainer: {
    position: 'absolute',
    width: '100%',
    // zIndex: 0,
  },
  detailContainer: {
    width: 269,
    marginBottom: 20,
  },
  title: {
    fontFamily: theme.fonts.inter.bold,
    fontSize: 16,
    color: theme.colors.fontLight,
    opacity: 0.75,
  },
  subText: {
    fontSize: 16,
    color: theme.colors.fontLight,
    opacity: 0.75,
  },
});
