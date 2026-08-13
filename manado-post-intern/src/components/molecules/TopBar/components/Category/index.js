// @ts-check

import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { theme } from '../../../../../assets';
import { TextInter } from '../../../../atoms';
/** @typedef {import('@react-navigation/native').NavigationProp<import('@react-navigation/native').ParamListBase>} GenericNavigator */

/**
 * @typedef {{
 *  id: number; name: string; alias: string; title: string;
 *  description: string; keyword: string;
 * }} SectionList
 */

/** @param {{dummy: SectionList[]}} props */
const Category = ({ dummy }) => {
  /** @type {GenericNavigator} */
  const navigation = useNavigation();

  return <View style={styles.bottomContainer}>
    <FlatList data={dummy} horizontal style={styles.flatList} renderItem={
      ({ item }) => <Pressable key={item?.alias} style={styles.itemContainer}
        onPress={
          () => navigation.navigate('MoreNews', { sectionId: item?.alias })
        }>

        <TextInter style={styles.itemLabel}>
          {item?.name}
        </TextInter>

      </Pressable>
    } />

    {/* <Pressable style={styles.more}><Ic3Dot /></Pressable> */}
  </View>
};

export default Category;

const styles = StyleSheet.create({
  bottomContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flatList: {
    flex: 1,
  },
  itemContainer: {
    paddingHorizontal: 24,
    paddingVertical: 4,
    // marginRight: 6,
    borderRadius: 12,
  },
  activeItem: {
    backgroundColor: theme.colors.skyBlue2,
  },
  itemLabel: {
    color: theme.colors.grey1,
    fontSize: 10,
    fontFamily: theme.fonts.inter.semiBold,
  },
  activeLabel: {
    color: theme.colors.white,
  },
  more: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    width: 20,
    height: 20,
    backgroundColor: theme.colors.MPWhite,
  },
});
