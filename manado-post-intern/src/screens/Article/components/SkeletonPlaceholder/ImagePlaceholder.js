import React, { useEffect, useRef } from 'react';
import {View, Animated, StyleSheet} from 'react-native';

const ImagePlaceholder = () => {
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
    <View>
      <Animated.View style={[styles.imagePlaceholder, animatedStyle]} />
    </View>
  );
};

const styles = StyleSheet.create({
  imagePlaceholder: {
    height: 350,
    width: '100%',
    backgroundColor: '#E0E0E0', // Gray background for skeleton
  },
});

export default ImagePlaceholder;
