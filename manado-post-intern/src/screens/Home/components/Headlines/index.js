import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { theme } from '../../../../assets';
import { Gap, TextInter } from '../../../../components';
import HeadlinesPlaceholder from '../SkeletonPlaceholder/HeadlinesPlaceholder';
import Card from './Card';

// const data = [0, 1, 2];

const Headlines = ({data}) => {

  if (!data) {
    return (
      <View>
        <View style={styles.titleContainer}>
        <TextInter style={styles.title}>Headlines</TextInter>
      </View>
      <Gap height={4} />
        <FlatList
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.flatListContentContainer}
          ItemSeparatorComponent={() => <Gap width={9} height={0} />}
          data={new Array(3).fill(null)}
          horizontal
          renderItem={() => <HeadlinesPlaceholder />}
        />
      </View>
    );
  }

  return (
    <View>
      <View style={styles.titleContainer}>
        <TextInter style={styles.title}>Headlines</TextInter>
      </View>
      <Gap height={4} />
      <FlatList
        overScrollMode="never"
        style={styles.headlineFlatList}
        contentContainerStyle={styles.headlineContentContainerStyle}
        horizontal
        data={data}
        renderItem={({item, index}) => <Card item={item} key={index} />}
      />
      <Gap height={12} />

      {/* <More /> */}
    </View>
  );
};

export default Headlines;

const styles = StyleSheet.create({
  titleContainer: {
    paddingHorizontal: 10,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Roboto',
    color: theme.colors.MPGrey2,
    fontWeight: '700',
    marginLeft: 16,
  },
  headlineContentContainerStyle: {
    paddingHorizontal: 12,
  },
});
