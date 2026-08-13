// @ts-check
/* eslint-disable prettier/prettier */
import { useNavigation } from '@react-navigation/native'
import React, { useEffect, useRef, useState } from 'react'
import { Image, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { IcBack, IcMagnifying, IcMetaMP, IcSort, IMGMPTextPrimary, theme } from '../../../assets'
import { sectionList } from '../../../data'
import { Gap } from '../../atoms'
import ModalCalendar from '../ModalCalendar'
import { Category, Input, InputPaper } from './components'
/** @typedef {import('@react-navigation/native').NavigationProp<import('@react-navigation/native').ParamListBase>} GenericNavigator */

/**
 * @param {{
 *  searchOnly?: boolean,
 *  type: string,
 *  onSearchPress?: (word: string) => void,
 * }} props
 */
const TopBar = ({
  searchOnly = false,
  type,
  onSearchPress = word => console.log('[components/TopBar] onSearchPress: executed with', word, 'with no logic handling!')
}) => {
  /** @type {GenericNavigator} */
  const navigation = useNavigation()

  const [activeSearch, setActiveSearch] = useState(false)

  const [searching, setSearching] = useState(false)
  const [calendarModal, setCalendarModal] = useState(false)

  const searchRef = useRef(/** @type {TextInput | null} */(null))

  const handleBurgerPress = () => navigation.navigate('SideMenu')
  const handleBackPress = () => navigation.goBack()

  useEffect(() => {
    searchRef.current?.focus()
  }, [activeSearch, searchRef.current])

  const TopRightPartials = type !== 'order' ?
    //rendering for page other than order
    <>
      <Gap width={24} />
      <Pressable onPress={() => handleBurgerPress()}>
        <IcSort />
      </Pressable>
    </>
    :
    //rendering for the order page
    <>
      <Pressable>
        <IcMetaMP />
      </Pressable>
      <Gap width={24} />
      <Pressable onPress={() => handleBurgerPress()}>
        <IcSort />
      </Pressable>
    </>

  const TopActionPartials = (activeSearch || ['order', 'meta'].includes(type)) ?
    //disables search button for order and meta page
    <></>
    :
    //shows search button for other pages
    !['home', 'region'].includes(type) ?
      //for pages other than home and region, if search button is pressed
      //it only sets the activeSearch state to true and not switch to 'Search' screen
      <Pressable onPress={() => setActiveSearch(true)}>
        <IcMagnifying />
      </Pressable>
      :
      //for home and region, pressing search button will switch to 'Search' screen
      //instead of showing up the search input field
      !searchOnly && //redundant check, hides search button if the input field is shown
      <Pressable onPress={() => navigation.navigate('Search')}>
        <IcMagnifying />
      </Pressable>

  const ActiveSearchPartial = !activeSearch ?
    //if activeSearch isn't true, then we aren't showing any input field to type search queries on
    //so specifically for home screen, we'll show the custom Category component. Pressing any of the
    //category item will switch the screen to MoreNews
    (type === 'home' && !searchOnly) && <Category{...{ dummy: sectionList }} />
    :
    <>
      {/* Meta page has a custom searching UI which the user pick a location and type something
        but it doesn't seems to have any functionality and so we would disable it for now
       */}
      {/* {type === 'meta' && <InputMeta />} */}

      {/* 3DPaper page has a custom searching UI which the user pick a search query and a date.
        i have yet to check if it actually do anything or not
       */}
      {type === 'paper' && <>
        {/* <InputPaper calendarModal={setCalendarModal} />
        <ModalCalendar isOpen={calendarModal} setIsOpen={setCalendarModal} /> */}
      </>}
    </>

  const SearchInputPartial =
    //either searchOnly or activeSearch should be true for input field to show
    (searchOnly || activeSearch) &&
    //input field to search won't appear on meta, paper, and order pages
    !['meta', 'paper', 'order'].includes(type) &&
    <Input
      {...{
        searchRef,
        setSearching,
        searching,
        searchOnly,
        onPress: word => onSearchPress(word)
      }}
    />

  const EndingGapPartial = !['meta', 'paper'].includes(type) && <Gap height={15} />

  return <View style={styles.container}>
    <View style={styles.topContainer}>
      {searchOnly && <Pressable onPress={handleBackPress}>
        <IcBack />
      </Pressable>}
      <Image style={styles.image} source={IMGMPTextPrimary} />
      <View style={styles.topActionContainer}>
        {TopActionPartials}
        {TopRightPartials}
      </View>
    </View>

    {ActiveSearchPartial}
    {SearchInputPartial}
    {EndingGapPartial}
  </View>
}

export default TopBar

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingHorizontal: 22,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,

    elevation: 5,
    shadowColor: 'rgba(0,0,0,0.5)',
  },
  topContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  image: {
    width: 139,
    resizeMode: 'contain',
  },
  topActionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
})