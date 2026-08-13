// @ts-check
import { FlatList, StyleSheet, Text, View } from 'react-native';
import React, { useMemo } from 'react';
import { Gap } from '../../../../components';
import { Card } from './components';
import ImageSkeletonPlaceholder from '../SkeletonPlaceholder/ImagePlaceholder';

//type definition for mparticle
/** @typedef {import('../../../../systems/news/infra/adapters').MpArticle} MpArticle */
//type definition for homebottomtabrouteparams
/** @typedef {import('../../../../routes').HomeBottomTabRouteParams} HomeBottomTabRouteParams */

/**
 * @param {{
 * items: {[region: string]: {icon: any, region: string, news: MpArticle[]}},
 * parentNav: import('@react-navigation/native-stack').NativeStackNavigationProp<import('../../../../routes').RoutesParam, "HomeTab", undefined>
 * }} props
 */
const Story = ({ items, parentNav }) => {
  //based on testing, sometimes the item will be null
  //therefore we output an empty view but with the same height
  //as the card that will be rendered so that the ui doesn't shift
  //that much
  if (!items || Object.keys(items).length === 0) {
    // return <View style={{height: 195}}>
    // </View>
    return (
      <View>
        <FlatList
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.flatListContentContainer}
          ItemSeparatorComponent={() => <Gap width={9} height={0} />}
          data={new Array(5).fill(null)} // Show 5 skeletons as placeholders
          horizontal
          renderItem={() => <ImageSkeletonPlaceholder />}
        />
      </View>
    );
  }

  // Commenting this one out
  // This should now be handled by News Module/System
  //
  // //we remove duplicated news by the id to fix the warning generated
  // //by the FlatList component below
  // const newsListUnique = items.reduce((finalArray, currentNews) =>
  //   finalArray.some(news => news.id === currentNews.id) ?
  //     //item already in the final array, skip modifying at this iteration
  //     finalArray :
  //     //item not yet in the final array, add it
  //     [...finalArray, currentNews]
  //   , /** @type {MpArticle[]} */([]))
  const data = useMemo(() => {
    const result = /** @type {{icon: any, region: string, news: MpArticle}[]} */ ([])

    for(const region in items) {
      const details = items[region]

      for(const news of details.news)
        result.push({icon: details.icon, region: details.region, news})
    }

    return result
  }, [items])

  return <View>
    <FlatList
      overScrollMode="never"
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.flatListContentContainer}
      ItemSeparatorComponent={() => <Gap width={9} height={0} />}
      data={data}
      horizontal
      renderItem={({ item }) =>
        <Card item={item} openArticle={articleId => parentNav.navigate('Article', { articleId, })} />
      }
    />
  </View>
};

export default Story;

const styles = StyleSheet.create({
  flatListContentContainer: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
});
