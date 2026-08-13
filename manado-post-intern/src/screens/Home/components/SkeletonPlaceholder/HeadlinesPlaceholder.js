import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';
import { theme } from '../../../../assets';
import { Gap } from '../../../../components';

const HeadlinesPlaceholder = () => {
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
      <Gap height={14} />

      <Animated.View style={styles.textPlaceholder}/>
      <Animated.View style={styles.textPlaceholder}/>
      <Animated.View style={styles.textPlaceholder}/>

      <Gap height={4} />

      <Animated.View style={styles.textShortPlaceholder}/>

      <Gap height={12} />

      <Animated.View style={[styles.buttonLargePlaceholder, animatedStyle]} />

      <Gap height={4} />

      <View style={styles.buttonContainer}>
        <Animated.View style={[styles.buttonSmallPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.buttonSmallPlaceholder, animatedStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 293,
    padding: 12,
    backgroundColor: theme.colors.white,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: theme.colors.headlines.borderColor,
    marginHorizontal: 4,
    marginStart: 16,
  },
  imagePlaceholder: {
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    width: '100%',
    height: 180,
    overflow: 'hidden',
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
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 35,
  },
  buttonLargePlaceholder: {
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    width: '100%',
    height: 35,
    overflow: 'hidden',
  },
  buttonSmallPlaceholder: {
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    width: '20%',
    height: 15,
    overflow: 'hidden',
  },
});

export default HeadlinesPlaceholder;
