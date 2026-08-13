// @ts-check
/* eslint-disable prettier/prettier */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Ic3DPaper,
  Ic3DPaperActive,
  IcLapor,
  IcLaporActive,
  IcMeta,
  IcMetaActive,
  IcMP,
  IcRegion,
  IcRegionActive,
  theme
} from '../../../assets';
import { TextInter } from '../../atoms';
/** @typedef {import('../../../routes').HomeBottomTabRouteParams} HomeBottomTabRouteParams */

/** @type {{[route: string]: any[]}} */
const iconMapping = {
  Forum: [<IcLapor />, <IcLaporActive />],
  Region: [<IcRegion />, <IcRegionActive />],
  Home: [<IcMP />, <IcMP />],
  Meta: [<IcMeta />, <IcMetaActive />],
  Paper3D: [<Ic3DPaper />, <Ic3DPaperActive />],
}

/** @type {{[route: string]: string | null}} */
const nameMapping = {
  Forum: 'Lapor',
  Region: 'Daerah',
  Home: null,
  Meta: 'Meta',
  Paper3D: '3D-Paper',
}

/**
 * @param {{
 *  route: import('@react-navigation/native').RouteProp<HomeBottomTabRouteParams, keyof HomeBottomTabRouteParams>,
 *  focused: boolean,
 * }} Props
 */
const BottomTabBar = ({ route, focused }) => {
  const Icon = () => iconMapping[route.name][focused ? 1 : 0]
  const Label = () => nameMapping[route.name] &&
    <TextInter style={styles.label}>{nameMapping[route.name]}</TextInter> ||
    <></>
  const innerStyle = route.name === 'Home' &&
    (focused && styles.homeContainerActive || styles.homeContainer) ||
    [styles.inner, focused && styles.active]

  return (<View style={styles.container}>
    <View style={innerStyle}>
      <Icon />
      <Label />
    </View>
  </View>)
};

export default BottomTabBar;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 8,
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: {
    backgroundColor: theme.colors.skyBlue,
    minWidth: 60,
    borderRadius: 8,
    // padding: 6,
  },
  label: {
    fontSize: 10,
    color: theme.colors.MPBlue1,
  },
  labelActive: {
    fontSize: 10,
    fontFamily: theme.fonts.inter.semiBold,
    color: theme.colors.white,
  },
  homeContainer: {
    height: 72,
    width: 72,
    borderRadius: 99,
    backgroundColor: theme.colors.MPBlue1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ECECEC',
    // marginBottom: 16,
  },
  homeContainerActive: {
    height: 72,
    width: 72,
    borderRadius: 99,
    backgroundColor: theme.colors.skyBlue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ECECEC',
    // marginBottom: 16,
  },
});
