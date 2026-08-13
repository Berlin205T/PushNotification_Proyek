// @ts-check
/* eslint-disable prettier/prettier */
import React from 'react';
import { Image, StyleSheet, TextInput, View, TouchableOpacity } from 'react-native';
import { IMGMPTextPrimary } from '../../../../assets';
import { IcCancel, IcFilter, IcSearch } from '../../assets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 
 * @param {{
 *  onRefresh?: () => void, 
 *  query?: string,
 *  setQuery?: React.Dispatch<React.SetStateAction<string>>,
 *  onShowFilterSheet?: () => void,
 *  navigation: import('@react-navigation/native').NavigationProp<import('@react-navigation/native').ParamListBase>
 *  route: import('@react-navigation/native').RouteProp<import('@react-navigation/native').ParamListBase>
 * }} Param 
 * */
const Header = ({
  onRefresh = () => console.warn('[Forum/component/Header] onRefresh has no logic!'),
  query = undefined,
  setQuery = () => console.warn('[Forum/component/Header] setQuery has no logic!'),
  onShowFilterSheet = () => console.warn('[Forum/component/Header] onShowFilterSheet has no logic!'),
  navigation,
  route
}) => {
  const handleShowFilterSheet = () => onShowFilterSheet();
  const handleRefresh = () => onRefresh();

  const renderSearchBar = () => {
    if (route.name === 'SearchStatus') {
      return (
        <TextInput
          style={styles.searchBar}
          placeholder="Cari laporan..."
          placeholderTextColor={'#617D97'}
          value={query}
          onChangeText={setQuery}
        />
      );
    }
    return null;
  };

  const renderIcons = () => {
    if (route.name === 'SearchStatus') {
      return (
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <IcCancel style={styles.iconCancel} />
        </TouchableOpacity>
      );
    }
    if (route.name === 'Forum') {
      return (
        <>
          <TouchableOpacity onPress={() => navigation.navigate('SearchStatus')}>
            <IcSearch style={styles.iconSearch} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleShowFilterSheet}>
            <IcFilter style={styles.iconFilter} />
          </TouchableOpacity>
        </>
      );
    }
    return null;
  };

  return (
    <View style={styles.headerContainer}>
      <View style={styles.headerTextContainer}>
        <Image source={IMGMPTextPrimary} style={styles.primaryTextMP} />
        <View style={{ flex: 1 }} />
        <View style={styles.iconSearchFilter}>{renderIcons()}</View>
      </View>
      {route.name !== 'Forum' && (
        <View style={styles.searchBarContainer}>{renderSearchBar()}</View>
      )}
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  headerContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingTop: 24,
    paddingBottom: 16,
    elevation: 2,
  },
  primaryTextMP: {
    height: 16,
    width: 140,
  },
  headerTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  iconSearchFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  searchBarContainer: {
    marginTop: '3%',
    height: 40,
    marginHorizontal: 20,
    width: 'auto',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    height: 40,
    width: '100%',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 16,
    paddingHorizontal: 10,
    backgroundColor: '#DFE8F5',
    opacity: 0.4,
    color: '#617D97',
    fontSize: 16,
    fontWeight: 'bold',
  },
  iconCancel: {
    //this wasn't defined b4
  },
  iconSearch: {
    //this wasn't defined b4
  },
  iconFilter: {
    //this wasn't defined b4
  }
});
