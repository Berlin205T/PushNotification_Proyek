import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';
import {theme} from '../../../../assets';
import { Gap } from '../../../../components';

const SkeletonPlaceholder = () => {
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
        <View style={styles.datePlaceholder}>
          <Animated.View style={[styles.textShortPlaceholder, animatedStyle]} />
          <Animated.View
            style={[styles.buttonRoundPlaceholder, animatedStyle]}
          />
        </View>
        <Gap height={4} />
        <View style={styles.line}></View>
        <Gap height={8} />
        <View style={styles.buttonContainer}>
          <Animated.View
            style={[styles.buttonPlaceholder, animatedStyle]}
          />
          <Animated.View
            style={[styles.buttonPlaceholder, animatedStyle]}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 21,
    backgroundColor: theme.colors.white,
    marginVertical: 4,
  },
  imagePlaceholder: {
    backgroundColor: '#E0E0E0',
    height: 135,
    width: '48%',
    borderRadius: 10,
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
    alignItems: 'center',
    marginStart: 8,
  },
  datePlaceholder: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  buttonRoundPlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E0E0E0',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 35,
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

export default SkeletonPlaceholder;
