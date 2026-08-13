// @ts-check
/* eslint-disable no-shadow */
/* eslint-disable no-unused-vars */
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { theme } from '../../../../assets';
import { Gap, More, TextInter } from '../../../../components';
import { regionList } from '../../../../data';
import Card from '../Card';
/** @typedef {import('../../../../api').LatestEndPointNewsList} LatestEndPointNewsList */
/** @typedef {import('../../../../api').NewsArticle} NewsArticle */

/**
 * @param {{
 *  item: LatestEndPointNewsList,
 *  onArticlePress: (item: NewsArticle) => void,
 *  onMorePress?: (regionId: string) => void,
 *  onTtsPress?: (title: string) => void,
 *  disableTts?: boolean,
 *  moreButtonLabel?: string,
 *  moreButtonLabelStyling?: { color: string, fontFamily: string, fontSize: number },
 *  moreButtonStyling?: import('react-native').StyleProp<import('react-native').ViewStyle>
 * }} Props
 */
const AreaSection = ({
  item,
  onArticlePress,
  onMorePress,
  onTtsPress,
  disableTts = false,
  moreButtonLabel,
  moreButtonLabelStyling,
  moreButtonStyling,
}) => {
  const region = regionList.find(r => r.name === item?.region)
  const regionLogo = region?.icon_url;

  return (
    <View style={styles.container}>
      <View style={styles.titleContainer}>
        <Image style={styles.logo} source={regionLogo} />
        <Gap width={10} />
        <TextInter style={styles.title}>{item?.region}</TextInter>
      </View>

      {item.latest.map(item => <Card
        key={item.id}
        id={item.id}
        item={item}
        onArticlePress={onArticlePress}
        onPressTtsButton={title => onTtsPress && onTtsPress(title)}
        onSendTitleToTts={(_, __) => { }}
        disableTts={disableTts}
      />)}

      <More
        // sectionId={regionId}
        sectionId={region?.alias || ''}
        label={moreButtonLabel}
        labelStyle={moreButtonLabelStyling}
        containerStyle={moreButtonStyling}
        {...{ onMorePress }}
      />
    </View>
  );
};

export default AreaSection;

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  titleContainer: {
    paddingLeft: 24,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: theme.colors.MPWhite4,
  },
  logo: {
    width: 25,
    height: 25,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 24,
    fontFamily: 'Roboto',
    fontWeight: '700',
    color: theme.colors.MPGrey2,
  },
});
