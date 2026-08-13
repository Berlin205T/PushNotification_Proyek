import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';
import {theme} from '../../../../assets';
import {Gap} from '../../../../components';

const NewsPlaceholder = () => {
  const shimmerAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnimation, {
          toValue: 1,
          duration: 800, // Speed of animation
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnimation, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const animatedStyle = {
    opacity: shimmerAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.4, 1], // Adjust opacity for shimmer effect
    }),
  };

  return (
    <View style={styles.articleContainer}>
      {/* Placeholder for Article Title */}
      <Animated.View style={[styles.skeletonTitle, animatedStyle]} />
      <Animated.View style={[styles.skeletonTitle2, animatedStyle]} />

      {/* Placeholder for Caption */}
      <Animated.View style={[styles.skeletonCaption, animatedStyle]} />

      <View style={styles.informationContainer}>
        {/* Placeholder for Timestamp and TTS Button */}
        <View style={styles.contextContainer}>
          <Animated.View style={[styles.skeletonTimestamp, animatedStyle]} />
          {/* Placeholder for Author List */}
          <View style={styles.authorContainer}>
            <Animated.View
              style={[styles.skeletonAuthorImage, animatedStyle]}
            />
            <Animated.View style={[styles.skeletonAuthorName, animatedStyle]} />
          </View>
        </View>

        <Animated.View style={[styles.skeletonTtsButton, animatedStyle]} />
      </View>

      {[...Array(4)].map((_, index) => (
        <View key={index}>
          <Gap height={14} />
          {/* Placeholder for Article Content */}
          <Animated.View style={[styles.skeletonArticleText, animatedStyle]} />
          <Animated.View style={[styles.skeletonArticleText2, animatedStyle]} />
          <Animated.View style={[styles.skeletonArticleText3, animatedStyle]} />
          <Animated.View style={[styles.skeletonArticleText2, animatedStyle]} />
        </View>
      ))}

      {/* Placeholder for Tag Section */}
      <Gap height={14} />
      <Animated.View style={[styles.skeletonTimestamp, animatedStyle]} />
      <Animated.View style={[styles.skeletonTag, animatedStyle]} />
    </View>
  );
};

const styles = StyleSheet.create({
  articleContainer: {
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderRadius: 24,
  },
  skeletonTitle: {
    width: '90%',
    height: 28,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
  },
  skeletonTitle2: {
    width: '70%',
    height: 28,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
  },
  skeletonCaption: {
    width: '60%',
    height: 15,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 7,
  },
  informationContainer: {
    flexDirection: 'row',
    marginTop: 7,
    alignItems: 'center',
  },
  authorContainer: {
    flexDirection: 'row',
    marginTop: 7,
    alignItems: 'center',
  },
  contextContainer: {
    flexDirection: 'column',
    marginTop: 7,
  },
  skeletonTimestamp: {
    width: 100,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
  },
  skeletonTtsButton: {
    width: 80,
    height: 20,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginLeft: 80,
    marginTop: 5,
  },
  skeletonAuthorImage: {
    width: 20,
    height: 20,
    borderRadius: 20,
    backgroundColor: '#E0E0E0',
  },
  skeletonAuthorName: {
    width: 100,
    height: 15,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginLeft: 5,
  },
  skeletonArticleText: {
    width: '100%',
    height: 15,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
  },
  skeletonArticleText2: {
    width: '70%',
    height: 15,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
  },
  skeletonArticleText3: {
    width: '50%',
    height: 15,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
  },
  skeletonTag: {
    width: 120,
    height: 15,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
  },
});

export default NewsPlaceholder;
