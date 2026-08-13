// @ts-check
import React, { useRef } from 'react';
import { Clipboard, Image, Linking, SafeAreaView, Share, ToastAndroid, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { IcCopyLink, IcGmaps, IMGRoundFacebook, IMGRoundInstagram, IMGRoundWhatsapp, theme } from '../../../../assets';
import { Gap, TextInter } from '../../../../components';
import { TopBar } from '../../components';
import { Gesture, GestureDetector, ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
/** @typedef {import('../../../../routes').RoutesParam} RoutesParam */

/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'MetaDetail'>} Param */
const Detail = ({ navigation, route }) => {
  // @ts-ignore
  const { item } = route.params;
  const insets = useSafeAreaInsets();
  console.log(item)

  const panGestureRef = useRef(/** @type {import('react-native-gesture-handler').GestureType | undefined} */(undefined));
  const panGesture = Gesture.Pan()
    .failOffsetY([-15, 15])
    .withRef(panGestureRef);


  /** @param {string} link */
  const handleLinkPress = link => {
    const phoneNoRegex = /([0-9]+)/g;
    if (link && link.match(phoneNoRegex)) {
      if (link[0] === '0') link = link.substring(1);
      return Linking.openURL(`https://wa.me/${link}`);
    }
    if (link) {
      Linking.openURL(link);
    }
  };

  return <ScrollView waitFor={panGestureRef} style={{ paddingTop: insets.top }}>
    <TopBar navigation={navigation} />
    <View>
      <View style={{ paddingLeft: 22, paddingRight: 10, height: 48, backgroundColor: theme.colors.white, justifyContent: 'center' }}>
        <TextInter style={{ fontSize: 24, fontFamily: 'Roboto', color: theme.colors.MPGrey2, fontWeight: '700' }}>
          {item?.site_name}
        </TextInter>
      </View>

      <GestureDetector gesture={panGesture}>
        <WebView
          style={{ top: -60, height: 700, width: '100%' }}
          source={{ uri: item?.link_360 }}
          onShouldStartLoadWithRequest={() => true}
          nestedScrollEnabled={true}
        />
      </GestureDetector>

      <View style={{
        backgroundColor: 'white',
        top: -155,
        paddingTop: 32,
        paddingHorizontal: 16,
        paddingBottom: 16,
        borderRadius: 8,
      }}>
        <TextInter style={{ fontSize: 14, color: theme.colors.dark1 }}>
          {item?.description}
        </TextInter>

        <Gap height={16} />

        {item?.address &&
          <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', borderRadius: 8, backgroundColor: theme.colors.MPBlue2, padding: 8 }}>
            <IcGmaps />
            <Gap width={16} />
            <TextInter style={{ fontSize: 12, color: theme.colors.white, flex: 1 }}>{item?.address}</TextInter>
          </View>
        }

        <Gap height={16} />

        <TextInter style={{ color: theme.colors.grey1 }}>
          Info lebih lanjut tentang lokasi ini
        </TextInter>

        <Gap height={16} />

        <View>
          {[
            {
              key: 'wa',
              icon: IMGRoundWhatsapp,
              label: item?.wa,
              onPress: () => handleLinkPress(item?.wa),
            },
            {
              key: 'fb',
              icon: IMGRoundFacebook,
              label: item?.fb,
              onPress: () => handleLinkPress(item?.fb),
            },
            {
              key: 'instagram',
              icon: IMGRoundInstagram,
              label: item?.instagram,
              onPress: () => handleLinkPress(item?.instagram),
            }
          ]
            .filter(info => info.label)
            .map(({ key, icon, label, onPress }) =>
              <TouchableOpacity key={key} onPress={onPress} style={{ flexDirection: 'row', marginBottom: 5, alignItems: 'center' }}>
                <Image style={{ width: 32, height: 32, resizeMode: 'contain', marginRight: 5 }} source={icon} />

                <TextInter style={{ fontSize: 15, color: 'black', flex: 1 }}>
                  {label}
                </TextInter>
              </TouchableOpacity>
            )}
        </View>

        <Gap height={16} />

        <TextInter style={{ fontSize: 14, fontFamily: theme.fonts.inter.semiBold, color: theme.colors.MPBlue2 }}>
          Page Link
        </TextInter>

        <Gap height={8} />

        <View style={{ flexDirection: 'row', padding: 10, alignItems: 'center', backgroundColor: '#E6E6E6', borderRadius: 16 }}>
          <TextInter
            style={{ flex: 1, fontFamily: theme.fonts.inter.semiBold, color: '#8F8F8F' }}
            selectable={true}
            onPress={() => {
              if (item?.website) {
                Linking.openURL(item.website);
              }
            }}
          >
            {item?.website || item?.link_360 || ''}
          </TextInter>

          <TouchableOpacity
            activeOpacity={0.8}
            style={{ marginLeft: 10 }}
            onPress={() => {
              Clipboard.setString(item?.website || item?.link_360 || '');
              ToastAndroid.show('Link copied to clipboard', ToastAndroid.SHORT);
            }}
          >
            <IcCopyLink />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  </ScrollView>
};

export default Detail;