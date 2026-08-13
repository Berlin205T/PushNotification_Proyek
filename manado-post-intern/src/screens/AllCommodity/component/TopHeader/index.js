// @ts-check
/* eslint-disable prettier/prettier */
import { useNavigation } from '@react-navigation/native'
import React, { createRef, useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { IcBack, theme } from '../../../../assets'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** @typedef {import('@react-navigation/native').NavigationProp<import('@react-navigation/native').ParamListBase>} GenericNavigator */

const TopHeader = ({ }) => {
  const insets = useSafeAreaInsets();
  /** @type {GenericNavigator} */
  const navigation = useNavigation()
  const [activeSearch, setActiveSearch] = useState(false)
  /** @type {React.LegacyRef<TextInput>} */
  const searchRef = createRef()

  const handleBackPress = () => navigation.goBack()

  useEffect(() => {
    searchRef.current?.focus()
  }, [activeSearch, searchRef.current])

  return <View style={styles.container}>
    <View style={{ height: insets.top, backgroundColor: 'rgba(0, 0, 0, 0.25)' }} />
    <View style={styles.topContainer}>
      <Pressable style={styles.backButton} onPress={handleBackPress}>
        <IcBack />
        <Text style={styles.backText}>back</Text>
      </Pressable>

      <Text style={styles.title}>MP KOMODITAS</Text>
    </View>

  </View>
}

export default TopHeader;

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.white,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: 'rgba(0,0,0,0.5)',
  },
  topContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    marginLeft: 8,
    fontStyle: 'normal',
    fontSize: 18,
    color: '#6496C2', // Warna biru standar iOS untuk link
  },
  title: {
    fontSize: 15,
    fontStyle: 'normal',
    fontWeight: '600',
    color: '#6496C2',
    textAlign: 'left',
  },
  topActionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
})