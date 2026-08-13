import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Pressable, SafeAreaView, StyleSheet, View } from 'react-native';
import WebView from 'react-native-webview';
import { IcBack, theme } from '../../../../assets';
import { Gap, TopBar } from '../../../../components';
import { screenHeightPercentage } from '../../../../utils';

const ReadPaper = ({ route }) => {
  const { item } = route.params;
  const navigation = useNavigation();
  return (<SafeAreaView style={{ flex: 1 }}>
    <View style={styles.container}>
      <View style={styles.topBarContainer}>
        <TopBar type="paper" />
      </View>
      <View style={styles.bodyContainer}>
        <View style={styles.headerContainer}>
          <Pressable onPress={() => navigation.goBack()}>
            <IcBack />
          </Pressable>
        </View>
      </View>

      <WebView style={{ flex: 1 }} source={{ uri: item?.pdf_link }} />
    </View>
  </SafeAreaView>);
};

export default ReadPaper;

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.white2,
    flex: 1,
  },
  topBarContainer: {
    zIndex: 100,
  },

  bodyContainer: {
    paddingTop: 12,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 24,
  },
});
