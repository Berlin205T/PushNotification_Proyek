import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';
import {theme} from '../../../../assets';
import { TextInter } from '../../../../components';

const RelatedNewsPlaceholder = () => {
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
      <View style={styles.container}>
        <Animated.View style={[styles.titlePlaceholder, animatedStyle]} />
        <Animated.View style={[styles.subtitlePlaceholder, animatedStyle]} />
        <Animated.View style={[styles.timestampPlaceholder, animatedStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: 8,
    backgroundColor: theme.colors.white,
    paddingHorizontal: 21,
    flexDirection: 'colum',
    alignItems: 'flex-start',
    marginVertical: 4,
  },
  titlePlaceholder: {
    width: '80%',
    height: 14,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
    marginStart: 16,
  },
  subtitlePlaceholder: {
    width: '50%',
    height: 14,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginTop: 4,
    marginStart: 16,
  },
  timestampPlaceholder: {
    width: 100,
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginStart: 16,
    marginTop: 16,
    marginBottom: 4,
  },
});

export default RelatedNewsPlaceholder;
