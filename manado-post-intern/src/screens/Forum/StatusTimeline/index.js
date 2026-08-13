// @ts-check
/* eslint-disable prettier/prettier */
/* eslint-disable prettier/prettier */
/* eslint-disable no-unused-vars */
/* eslint-disable prettier/prettier */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-shadow */
/* eslint-disable react-native/no-inline-styles */
import BottomSheet from '@gorhom/bottom-sheet';
import NetInfo from '@react-native-community/netinfo';
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import database from '@react-native-firebase/database';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import { Gap } from '../../../components';
import { IcPencil } from '../assets';
import CardList from '../components/CardList';
import FilterBottomSheet from '../components/FilterBottomSheet';
import Header from '../components/Header';
import ReportBottomSheet from '../components/ReportBottomSheet';
const screenWidth = Dimensions.get('window').width;

/** 
 * @typedef {{[key: string]: {
 *   commentDate: number;
 *   fullName: string;
 *   likes: number;
 *   userId: string;
 *   userProfile: string;
 *   value: string;
 * }}} ForumPostCommentsReplies
 */

/**
 * @typedef {{[key: string]: {
 *  commentDate: number;
 *  fullName: string;
 *  likes: number;
 *  replies?: ForumPostCommentsReplies;
 *  userId: string;
 *  userProfile: string;
 *  value: string;
 * }}} ForumPostComments
 */

/**
 * @typedef {{
 * isVerified: boolean,
 * verificationLink: string,
 * verifiedBy: string,
 * verifiedAt: string,
 * }} ForumPostVerificationData
 */

/**
 * @typedef {{
 *  caption: string,
 *  comments: ForumPostComments | '',
 *  createDate: string,
 *  downVote: number,
 *  image: string,
 *  owner: string,
 *  postDate: number,
 *  totalComments: number,
 *  type: string,
 *  upVote: number,
 *  userId: string,
 *  userPhoto: string,
 *  userEmail?: string,
 *  category?: string,
 *  verificationData?: ForumPostVerificationData
 *  customProperties?: {[key: string]: any}
 *  }} ForumPost
 */
/** @typedef {{[key: string]: ForumPost}} ForumPosts */
/** @typedef {import('../../../routes').HomeBottomTabRouteParams} HomeBottomTabRouteParams */
/** @typedef {import('../DetailStatus').RoutesParam} PrivateRouteParams */
/** @typedef {import('@react-navigation/native-stack')} RNNS */
/** @typedef {'postDateNew' | 'postDateOld' | 'upVote' | 'downVote' | 'userPosts'} SortOptions */

const categories = ['all', 'umum', 'kecelakaan', 'gangguan fasilitas']

/**
 * @type {React.FC<{
 *  category: string,
 *  disabled: boolean,
 *  selectedCategory: string,
 *  onCategoryPress?: (category: string) => void,
 * }>}
 */
const CategoryBarButton = React.memo(({ category, disabled, selectedCategory, onCategoryPress }) => {
  /** @type {() => void} */
  const handlePress = useCallback(() => {
    if (!disabled) {
      onCategoryPress?.(category);
    }
  }, [category, disabled, onCategoryPress]);

  return (
    <TouchableOpacity
      style={{ paddingVertical: 8, paddingHorizontal: 4, flexBasis: 'auto', flexGrow: 1, flexShrink: 1, }}
      onPress={handlePress}
      disabled={disabled}
    >
      <View style={{
        flexDirection: 'row',
        backgroundColor: selectedCategory === category ? '#00599B' : undefined,
        paddingHorizontal: 16,
        paddingVertical: 8,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: selectedCategory === category ? 0 : 1,
        borderColor: '#00599B',
        borderRadius: 99,
        marginVertical: 5
      }}>
        <Text style={{
          fontSize: 14,
          color: selectedCategory === category ? 'white' : '#00599B',
          textAlign: 'center',
          textAlignVertical: 'center',
          fontWeight: 'bold',
        }}>
          {category}
        </Text>
      </View>
    </TouchableOpacity>
  );
})

/**
 * @type {React.FC<{
 *  categories: string[],
 *  disabled: boolean,
 *  selectedCategory?: string,
 *  onCategoryPress?: (category: string) => void,
 * }>}
 */
const CategoryBarList = React.memo(({ categories, disabled, selectedCategory = '', onCategoryPress }) => {
  return <>{categories.map((category, idx) => <CategoryBarButton
    key={idx}
    category={category}
    disabled={disabled}
    selectedCategory={selectedCategory}
    onCategoryPress={onCategoryPress}
  />)}</>;
})

/** @param {{ setIsOverflowing: (overflowing: boolean | null) => void}} param */
const MeasuringLayout = ({ setIsOverflowing }) => {
  const [containerWidth, setContainerWidth] = useState(/** @type {number | null} */(null));
  const [contentWidth, setContentWidth] = useState(/** @type {number | null} */(null));

  /** @type {(e: import('react-native').LayoutChangeEvent) => void} */
  const onContainerLayout = useCallback((e) => {
    const { width } = e.nativeEvent.layout;
    if (!containerWidth)
      setContainerWidth(width);
  }, []);

  /** @type {(e: import('react-native').LayoutChangeEvent) => void} */
  const onContentLayout = useCallback((e) => {
    const { width } = e.nativeEvent.layout;
    if (!contentWidth)
      setContentWidth(width);
  }, []);

  useEffect(() => {
    if (containerWidth !== null && contentWidth !== null) {
      const overflowing = contentWidth > containerWidth;
      setIsOverflowing(overflowing);
    }
  }, [containerWidth, contentWidth, setIsOverflowing]);

  const hasMeasuredCategoryBar = containerWidth !== null && contentWidth !== null;

  return !hasMeasuredCategoryBar ?
    <View onLayout={onContainerLayout} style={{ width: '100%' }}>
      <View onLayout={onContentLayout} style={{ position: 'absolute', top: -1000, zIndex: -1, opacity: 0, }}>
        <View style={{ flexDirection: 'row', paddingHorizontal: 16 }}>
          <CategoryBarList categories={categories} disabled />
        </View>
      </View>
    </View> :
    <></>
}


/** @param {import('@react-navigation/bottom-tabs').BottomTabScreenProps<HomeBottomTabRouteParams, 'Forum'>} Props */
const StatusTimeline = ({ navigation, route }) => {
  //data related states
  const [isConnected, setIsConnected] = useState(/** @type {boolean | null} */(true));
  const [targetPostId, setTargetPostId] = useState(/** @type {string | null} */(null));
  const [currentUser, setCurrentUser] = useState(/** @type {FirebaseAuthTypes.User | null} */(null));
  const [isUserJournalist, setIsUserJournalist] = useState(/** @type {boolean | null} */(null));
  const [journalists, setJournalists] = useState(/** @type {{[userId: string]: string}} */({}));
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortOption, setSortOption] = useState(/** @type {{id: number, label: string, sortKey: SortOptions}} */({
    id: 1,
    label: 'Laporan Terbaru',
    sortKey: 'postDateNew'
  }));

  //ui related states
  const [isBottomSheetVisible, setBottomSheetVisible] = useState(false);
  const bottomSheetRef = useRef(/** @type {BottomSheet | null} */(null));
  const reportSnapPoints = useMemo(() => ['100%'], []);
  //--
  const [isFilterSheetVisible, setFilterSheetVisible] = useState(false);
  const filterBottomSheetRef = useRef(null);
  const filterSnapPoints = useMemo(() => ['80%'], []);
  //--
  const [isCategoryBarOverflowing, setIsCategoryBarOverflowing] = useState(/** @type {boolean | null} */(null));
  const categoryBarScrollViewRef = useRef(/** @type {import('react-native').ScrollView | null} */(null));
  //--
  const [verificationModal, setVerificationModal] = useState(/** @type {React.JSX.Element | null} */(null))

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => setIsConnected(state.isConnected));
    const currentUser = auth().currentUser;

    if (!currentUser) {
      console.log('[Forum/StatusTimeline] cannot get current user, assuming not logged in');
      return;
    }

    setCurrentUser(currentUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!currentUser)
      return;

    if (isUserJournalist !== null)
      return;

    const checkJournalistStatus = async () => {
      if (!currentUser.email)
        return;

      try {
        const journalistsRef = database().ref('/journalist');
        /** @type {{[userId: string]: string} | null} */
        const journalists = (await journalistsRef.once('value')).val();

        if (!journalists) {
          console.log('[Forum/StatusTimeline] checkJournalistStatus: no journalists found');
          setIsUserJournalist(false);
          return;
        }

        console.log('[Forum/StatusTimeline] checkJournalistStatus: journalists found:', journalists);

        const isJournalist = Object.values(journalists).includes(currentUser.email);
        setIsUserJournalist(isJournalist);
        setJournalists(journalists);
      } catch (err) {
        const error = !(err instanceof Error) ? new Error(String(err)) : err;

        console.error('[Forum/StatusTimeline] checkJournalistStatus: error: ',
          error.message,
          '\n\nstacktrace: ', error.stack);
      }
    };

    checkJournalistStatus();
  }, [currentUser]);

  useEffect(() => {
    if (!isCategoryBarOverflowing && categoryBarScrollViewRef.current)
      return;

    const bounceAnimation = () => {
      setTimeout(() => {
        categoryBarScrollViewRef.current?.scrollTo({
          x: 25,
          animated: true,
        });
      }, 500 + 1750);

      setTimeout(() => {
        categoryBarScrollViewRef.current?.scrollTo({
          x: 0,
          animated: true,
        });
      }, 1000 + 1750);
    }

    bounceAnimation();
  }, [isCategoryBarOverflowing])

  /** @type {(option: {id: number, label: string, sortKey: SortOptions}) => void} */
  const handleSelectSort = useCallback((option) => {
    console.log('[Forum/StatusTimeline] handleSelectSort: selected option:', option);
    setSortOption(option);
  }, []);

  /** @type {(id: string) => void} */
  const openBottomSheet = useCallback((id) => {
    console.log('[Forum/StatusTimeline] openBottomSheet: opening bottom sheet with id:', id);
    setTargetPostId(id);
    setBottomSheetVisible(true);
    bottomSheetRef.current?.expand();
  }, []);

  /** @type {() => void} */
  const closeBottomSheet = useCallback(() => {
    console.log('[Forum/StatusTimeline] closeBottomSheet: closing bottom sheet');
    setBottomSheetVisible(false);
    bottomSheetRef.current?.close();
  }, []);

  /** @type {(category: string) => void} */
  const handleCategorySelection = useCallback((category) => {
    console.log(`[Forum/StatusTimeline] Selected category: ${category}`);
    setSelectedCategory(category);
  }, []);

  /** @type {() => void} */
  const handleShowFilterSheet = useCallback(() => {
    console.log('[Forum/StatusTimeline] handleShowFilterSheet: showing filter sheet');
    setFilterSheetVisible(true);
  }, []);

  /* @type {() => void} */
  const handleHideFilterSheet = useCallback(() => {
    console.log('[Forum/StatusTimeline] handleHideFilterSheet: hiding filter sheet');
    setFilterSheetVisible(false);
  }, []);

  /** @type {() => void} */
  const handleCreateStatusButtonPress = useCallback(() => {
    console.log('[Forum/StatusTimeline] handleCreateStatusButtonPress: navigating to CreateStatus');

    /* @type {import('@react-navigation/native-stack').NativeStackNavigationProp<PrivateRouteParams>} */
    const parentNav = navigation.getParent();
    parentNav?.navigate('CreateStatus');
  }, [navigation]);

  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#E7F0F5', }}>
    {/* for the category bar */}
    <MeasuringLayout setIsOverflowing={setIsCategoryBarOverflowing} />

    <View style={{ backgroundColor: 'white', elevation: 8, }}>
      <Header onShowFilterSheet={handleShowFilterSheet} {...{ navigation, route }} />

      <View style={{ height: 16 }} />

      <TouchableOpacity style={styles.createStatusButton} onPress={handleCreateStatusButtonPress}>
        <Text style={styles.createStatusTextStyle}>Tulis Laporan Anda</Text>
        <IcPencil />
      </TouchableOpacity>

      <Gap height={5} />

      {/* Category Buttons */}
      {isCategoryBarOverflowing !== null && (isCategoryBarOverflowing ?
        <ScrollView ref={categoryBarScrollViewRef} horizontal contentContainerStyle={{ paddingHorizontal: 16 }}>
          <CategoryBarList categories={categories} onCategoryPress={handleCategorySelection} disabled={false} selectedCategory={selectedCategory} />
        </ScrollView> :
        <View style={{ flexDirection: 'row', paddingHorizontal: 16 }}>
          <CategoryBarList categories={categories} onCategoryPress={handleCategorySelection} disabled={false} selectedCategory={selectedCategory} />
        </View>
      )}
    </View>

    <CardList
      onReportPress={openBottomSheet}
      connection={isConnected || false}
      sortOption={sortOption}
      userId={currentUser?.uid}
      selectedCategory={selectedCategory}
      currentUser={currentUser}
      setVerificationModal={setVerificationModal}
      isUserJournalist={isUserJournalist}
      journalists={journalists}
    />

    {isFilterSheetVisible && <BottomSheet
      ref={filterBottomSheetRef}
      index={0}
      snapPoints={filterSnapPoints}
      enablePanDownToClose={true}
      onClose={handleHideFilterSheet}>
      <FilterBottomSheet onClose={handleHideFilterSheet} onSelectSort={handleSelectSort} selectedOption={sortOption.id} />
    </BottomSheet>}

    {isBottomSheetVisible && <BottomSheet
      ref={bottomSheetRef}
      index={0}
      snapPoints={reportSnapPoints}
      enablePanDownToClose={true}
      onClose={closeBottomSheet}>
      <ReportBottomSheet onClose={closeBottomSheet} postedId={targetPostId} />
    </BottomSheet>}

    {verificationModal &&
      <View style={{
        position: 'absolute',
        width: '100%',
        height: '100%',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
      }}>
        {verificationModal}
      </View>
    }
  </GestureHandlerRootView>
};

export default StatusTimeline;

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  createStatusButton: {
    flexDirection: 'row',
    marginHorizontal: 15,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#00599B',
    borderRadius: 16,
  },
  createStatusTextStyle: {
    fontSize: 13,
    color: '#ffffff',
    marginRight: 8,
    fontWeight: 'semibold',
  },
  bottomSheetWide: {
    width: 400,
  },
  categoryButton: {
    flexDirection: 'row',
    width: screenWidth * 0.2, // Adjust based on how many buttons you have
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#00599B',
    borderRadius: 16,
  },
  categoryButtonActive: {
    backgroundColor: '#00599B',
  },
  categoryButtonInactive: {
    backgroundColor: '#FFFFFF',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  categoryTextInactive: {
    color: '#00599B',
  },
});
