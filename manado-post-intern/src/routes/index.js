// @ts-check
/* eslint-disable prettier/prettier */
/* eslint-disable react/no-unstable-nested-components */

/*
 * ██████╗  ██████╗     ███╗   ██╗  ██████╗  ████████╗     ██████╗ ██╗  ██╗  █████╗  ███╗   ██╗ ██████╗  ███████╗
 * ██╔══██╗██╔═══██╗    ████╗  ██║ ██╔═══██╗ ╚══██╔══╝    ██╔════╝ ██║  ██║ ██╔══██╗ ████╗  ██║██╔════╝  ██╔════╝
 * ██║  ██║██║   ██║    ██╔██╗ ██║ ██║   ██║    ██║       ██║      ███████║ ███████║ ██╔██╗ ██║██║  ███╗ █████╗
 * ██║  ██║██║   ██║    ██║╚██╗██║ ██║   ██║    ██║       ██║      ██╔══██║ ██╔══██║ ██║╚██╗██║██║   ██║ ██╔══╝
 * ██████╔╝╚██████╔╝    ██║ ╚████║ ╚██████╔╝    ██║       ╚██████╗ ██║  ██║ ██║  ██║ ██║ ╚████║╚██████╔╝ ███████╗
 * ╚═════╝  ╚═════╝     ╚═╝  ╚═══╝  ╚═════╝     ╚═╝        ╚═════╝ ╚═╝  ╚═╝ ╚═╝  ╚═╝ ╚═╝  ╚═══╝ ╚═════╝  ╚══════╝
 *
 * ████████╗ ██╗  ██╗ ███████╗     ██████╗  ██████╗ ██████╗  ███████╗
 * ╚══██╔══╝ ██║  ██║ ██╔════╝    ██╔════╝ ██╔═══██╗██╔══██╗ ██╔════╝
 *    ██║    ███████║ █████╗      ██║      ██║   ██║██║  ██║ █████╗
 *    ██║    ██╔══██║ ██╔══╝      ██║      ██║   ██║██║  ██║ ██╔══╝
 *    ██║    ██║  ██║ ███████╗    ╚██████╗ ╚██████╔╝██████╔╝ ███████╗
 *    ╚═╝    ╚═╝  ╚═╝ ╚══════╝     ╚═════╝  ╚═════╝ ╚═════╝  ╚══════╝
 *
 * ███████╗  ██████╗ ██████╗  ███╗   ███╗  █████╗  ████████╗ ████████╗ ██╗ ███╗   ██╗  ██████╗
 * ██╔════╝ ██╔═══██╗██╔══██╗ ████╗ ████║ ██╔══██╗ ╚══██╔══╝ ╚══██╔══╝ ██║ ████╗  ██║ ██╔════╝
 * █████╗   ██║   ██║██████╔╝ ██╔████╔██║ ███████║    ██║       ██║    ██║ ██╔██╗ ██║ ██║  ███╗
 * ██╔══╝   ██║   ██║██╔══██╗ ██║╚██╔╝██║ ██╔══██║    ██║       ██║    ██║ ██║╚██╗██║ ██║   ██║
 * ██║      ╚██████╔╝██║  ██║ ██║ ╚═╝ ██║ ██║  ██║    ██║       ██║    ██║ ██║ ╚████║ ╚██████╔╝
 * ╚═╝       ╚═════╝ ╚═╝  ╚═╝ ╚═╝     ╚═╝ ╚═╝  ╚═╝    ╚═╝       ╚═╝    ╚═╝ ╚═╝  ╚═══╝  ╚═════╝
 *
 * please disable Prettier and ESLint plugins
 * before making changes and saving
 */

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useContext, useEffect } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTabBar, TopBar } from '../components';
import { StatusBarContext } from '../context/StatusBarContext';
import {
  AboutUs,
  Ads,
  Order as AdsOrder,
  Preview as AdsPreview,
  AiChat,
  AllCommodity,
  Article,
  ChannelTagSelection,
  ChooseCanal,
  ChooseRegion,
  CreateAds,
  GamingHub,
  Highlight,
  Home,
  MPDigitalAll,
  MPKoranAll,
  Marketplace,
  Meta,
  MetaDetail,
  MetaMore,
  MoreNews,
  NewPassword,
  OTPVerification,
  Onboarding,
  Paper3D,
  Profile,
  ReadPaper,
  Region,
  RegionIos,
  RegionSearch,
  Search,
  SearchPaper,
  SideMenu,
  SignIn,
  Splash,
  StatusTimeline,
  Subscription,
  WriteNews,
} from '../screens';
import CommodityDetail from '../screens/AllCommodity/component/DetailCommodity';
import CreateStatus from '../screens/Forum/CreateStatus';
import DetailStatus from '../screens/Forum/DetailStatus';
import SearchStatus from '../screens/Forum/SearchStatus';

/**
 * @typedef {{
 *  id: string,
 *  submitter: {
 *    id: string | undefined,
 *    fullName: string | undefined | null,
 *    profilePicUrl: string | undefined | null,
 *    phoneNumber: string | undefined | null,
 *  },
 *  eventType: string,
 *  formData: any,
 *  createDate: string,
 *  modifyDate: string,
 *  status: 'active',
 * }} SubmissionData
 */

/**
 * @typedef {{
 *  Splash: undefined,
 *  RegionIos: undefined,
 *  Onboarding: undefined,
 *  SignIn: undefined,
 *  OTPVerification: undefined,
 *  NewPassword: undefined,
 *  ChooseCanal: undefined,
 *  ChooseRegion: undefined,
 *  HomeTab: {
 *    screen?: keyof HomeBottomTabRouteParams, //union of all the screens
 *    params?: HomeBottomTabRouteParams[keyof HomeBottomTabRouteParams] //union of all the screens params
 *  } | undefined, //makes the screens and params optional
 *  Search: undefined,
 *  MPDigitalAll: undefined,
 *  SearchPaper: undefined,
 *  ReadPaper: undefined,
 *  MPKoranAll: undefined,
 *  RegionSearch: undefined,
 *  Highlight: undefined,
 *  Article: {articleId?: number | string},
 *  SideMenu: undefined,
 *  Profile: undefined,
 *  AboutUs: undefined,
 *  Subscription: undefined,
 *  Ads: undefined,
 *  AdsPreview: undefined,
 *  AdsOrder: undefined,
 *  Marketplace: undefined,
 *  CreateAds: undefined,
 *  MetaDetail: undefined,
 *  MoreNews: {forYou?: boolean, latest?: boolean, sectionId?: any, newsForYou?: any, tag?: string} | undefined,
 *  MetaMore: undefined,
 *  WriteNews: undefined,
 *  CreateStatus: undefined,
 *  DetailStatus: { post: import('../screens/Forum/components/CardList').ForumPostExtra },
 *  SearchStatus: undefined,
 *  ChannelTagSelection: undefined,
 *  AiChat: undefined,
 *  XpresiParty: undefined,
 *  RegisterForm: {
 *    eventType?: string, 
 *    formTitle: string, 
 *    xpresiPartyConfig: import('../screens/XpresiParty').XpresiPartyConfig,
 *    user: {
 *      id: string | undefined, 
 *      fullName: string | undefined | null, 
 *      profilePicUrl: string | undefined | null,
 *      phoneNumber: string | undefined | null,
 *    },
 *    isEditing: boolean,
 *    editingSubmissionData?: SubmissionData
 *  },
 *  WarbiasaLeagueRegisterForm: {
 *    eventType?: string, 
 *    formTitle: string, 
 *    warbiasaLeagueConfig: import('../screens/WarbiasaLeague').WarbiasaLeagueConfig,
 *    user: {
 *      id: string | undefined, 
 *      fullName: string | undefined | null, 
 *      profilePicUrl: string | undefined | null,
 *      phoneNumber: string | undefined | null,
 *    },
 *    isEditing: boolean,
 *    editingSubmissionData?: SubmissionData
 *  },
 *  GamingHub: undefined,
 *  WarbiasaLeague: undefined,
 *  AllCommodity: undefined, 
 *  CommodityDetail: { commodity: string },
 * }} RoutesParam
 */

/**
 * @typedef {{
 *  Home: undefined,
 *  Forum: {id?: any, refresh?: boolean} | undefined,
 *  Region: undefined,
 *  Meta: undefined,
 *  Paper3D: undefined,
 * }} HomeBottomTabRouteParams
 */

/**
 * @param {import('@react-navigation/bottom-tabs').BottomTabBarProps} props 
 */
const BottomTabBarContainer = ({ state, descriptors, navigation, insets }) => {
  return <View style={{
    backgroundColor: 'white',
    elevation: 16,
    borderTopRightRadius: 20,
    borderTopLeftRadius: 20,
    flexDirection: 'row',
  }}>
    {state.routes.map((route, idx) => {
      const { options } = descriptors[route.key]
      const label = options.tabBarLabel ?? options.title ?? route.name
      const isFocused = state.index === idx

      const onPress = () => {
        const evt = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })

        if (!isFocused && !evt.defaultPrevented)
          navigation.navigate(route.name)
      }

      const typeCoercedRoute = /** @type {import('@react-navigation/native').RouteProp<HomeBottomTabRouteParams, keyof HomeBottomTabRouteParams>} */ (route)

      return <TouchableOpacity key={route.key} onPress={onPress} style={{
        flex: 1,
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginTop: -16
      }}>
        <BottomTabBar route={typeCoercedRoute} focused={isFocused} key={idx} />
      </TouchableOpacity>
    })}
  </View>
}

/**
 * Home Bottom Tab Bar Navigation Routes
 */
/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'HomeTab'>} Param */
const HomeTab = ({ navigation, route }) => {
  /** @type {ReturnType<typeof import('@react-navigation/bottom-tabs').createBottomTabNavigator<HomeBottomTabRouteParams>>} */
  const Tab = createBottomTabNavigator();
  const statusBarContext = useContext(StatusBarContext);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (!statusBarContext)
        return;

      statusBarContext.setStyle({
        backgroundColor: 'transparent',
        barStyle: 'default',
      })
    })

    return unsubscribe
  }, [navigation])

  return <SafeAreaView style={{ flex: 1 }}>
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({ header: () => <TopBar type="home" />, })}
      tabBar={BottomTabBarContainer}
    >
      <Tab.Screen name="Forum" component={StatusTimeline} options={{ headerShown: false }} />
      <Tab.Screen name="Region" component={Region} options={{ headerShown: false }} />
      <Tab.Screen name="Home">{props => <Home {...props} parentNav={navigation} />}</Tab.Screen>
      <Tab.Screen name="Meta" component={Meta} options={{ headerShown: false }} />
      <Tab.Screen name="Paper3D" component={Paper3D} options={{ headerShown: false }} />
    </Tab.Navigator>
  </SafeAreaView>
}

const Routes = () => {
  /** @type {ReturnType<typeof import('@react-navigation/native-stack').createNativeStackNavigator<RoutesParam>>} */
  const Stack = createNativeStackNavigator();

  return (
    <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={Splash} />
      <Stack.Screen name="RegionIos" component={RegionIos} />
      <Stack.Screen name="Onboarding" component={Onboarding} />
      <Stack.Screen name="SignIn" component={SignIn} />
      <Stack.Screen name="OTPVerification" component={OTPVerification} />
      <Stack.Screen name="NewPassword" component={NewPassword} />
      <Stack.Screen name="ChooseCanal" component={ChooseCanal} />
      <Stack.Screen name="ChooseRegion" component={ChooseRegion} />
      <Stack.Screen name="HomeTab" component={HomeTab} />
      <Stack.Screen name="Search" component={Search} />
      <Stack.Screen name="MPDigitalAll" component={MPDigitalAll} />
      <Stack.Screen name="SearchPaper" component={SearchPaper} />
      <Stack.Screen name="ReadPaper" component={ReadPaper} />
      <Stack.Screen name="MPKoranAll" component={MPKoranAll} />
      <Stack.Screen name="RegionSearch" component={RegionSearch} />
      <Stack.Screen name="Highlight" component={Highlight} />
      <Stack.Screen name="Article" component={Article} />
      <Stack.Screen name="SideMenu" component={SideMenu} />
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="AboutUs" component={AboutUs} />
      <Stack.Screen name="Subscription" component={Subscription} />
      <Stack.Screen name="Ads" component={Ads} />
      <Stack.Screen name="AdsPreview" component={AdsPreview} />
      <Stack.Screen name="AdsOrder" component={AdsOrder} />
      <Stack.Screen name="Marketplace" component={Marketplace} />
      <Stack.Screen name="CreateAds" component={CreateAds} />
      <Stack.Screen name="MetaDetail" component={MetaDetail} />
      <Stack.Screen name="MoreNews" component={MoreNews} />
      <Stack.Screen name="MetaMore" component={MetaMore} />
      <Stack.Screen name="WriteNews" component={WriteNews} />
      <Stack.Screen name="CreateStatus" component={CreateStatus} />
      <Stack.Screen name="DetailStatus" component={DetailStatus} />
      <Stack.Screen name="SearchStatus" component={SearchStatus} />
      <Stack.Screen name="ChannelTagSelection" component={ChannelTagSelection} />
      <Stack.Screen name="AiChat" component={AiChat} />
      <Stack.Screen name="GamingHub" component={GamingHub} />
      <Stack.Screen name="AllCommodity" component={AllCommodity} />
      <Stack.Screen name="CommodityDetail" component={CommodityDetail} />
    </Stack.Navigator>
  );
};

export default Routes;
