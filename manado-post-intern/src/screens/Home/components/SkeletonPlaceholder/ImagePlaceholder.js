import React, { useEffect, useRef } from 'react';
import {View, Animated, StyleSheet} from 'react-native';

const ImageSkeletonPlaceholder = () => {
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
      <Animated.View style={[styles.textPlaceholder, animatedStyle]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 190,
    width: 108,
    padding: 16,
    flexDirection: 'column',
    alignItems: 'center',
  },
  imagePlaceholder: {
    height: 160,
    width: 108,
    borderRadius: 10,
    backgroundColor: '#E0E0E0', // Gray background for skeleton
    marginBottom: 8,
  },
  textPlaceholder: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E0E0E0',
    marginBottom: 6,
  },
});

export default ImageSkeletonPlaceholder;
