import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';
import {theme} from '../../../../assets';
import { Gap } from '../../../../components';

const NewsRecentPlaceholder = () => {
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
    <View style={styles.container}>
      <Animated.View style={[styles.imagePlaceholder, animatedStyle]} />
      <View style={styles.informationPlaceholder}>
        <Animated.View style={[styles.textPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.textPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.textPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.textShortPlaceholder, animatedStyle]} />
        <Gap height={4} />
        <View style={styles.line}></View>
        <Gap height={8} />
      </View>
      <View style={styles.buttonContainer}>
          <Animated.View
            style={[styles.buttonPlaceholder, animatedStyle]}
          />
          <Animated.View
            style={[styles.buttonPlaceholder, animatedStyle]}
          />
        </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'column',
    backgroundColor: theme.colors.white,
    marginVertical: 4,
  },
  imagePlaceholder: {
    backgroundColor: '#E0E0E0',
    height: 180,
    width: '100%',
  },
  textPlaceholder: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
    marginBottom: 6,
  },
  textShortPlaceholder: {
    width: '20%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
    marginBottom: 6,
  },
  informationPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 35,
    paddingVertical: 8,
  },
  buttonPlaceholder: {
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    width: '20%',
    height: 15,
    overflow: 'hidden',
  },
  line: {
    backgroundColor: '#E0E0E0',
    width: '100%',
    height: 1,
  }
});

export default NewsRecentPlaceholder;
