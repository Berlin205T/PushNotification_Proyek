import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';
import {theme} from '../../../../assets';
import {Gap} from '../../../../components';

const CardPlaceholder = () => {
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

      <View style={styles.informationPlaceholder}>
        <Animated.View style={[styles.buttonRoundPlaceholder, animatedStyle]} />
        <Animated.View style={styles.usernamePlaceholder} />
        <Animated.View style={styles.textShortPlaceholder} />
        <Animated.View style={[styles.buttonRoundSmallPlaceholder, animatedStyle]} />
      </View>

      <Gap height={14} />

      <Animated.View style={styles.textPlaceholder} />
      <Animated.View style={styles.textPlaceholder} />
      <Animated.View style={styles.textPlaceholder} />

      <Gap height={4} />

      <Animated.View style={styles.textShortPlaceholder} />

      <Gap height={12} />

      <View style={styles.buttonContainer}>
        <Animated.View style={[styles.buttonPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.buttonPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.buttonSmallPlaceholder, animatedStyle]} />
        <Animated.View style={[styles.buttonSharePlaceholder, animatedStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minHeight: 350,
    backgroundColor: '#FFFFFF',
    marginTop: 10,
    borderRadius: 8,
    elevation: 3,
    padding: 14,
    marginBottom: 5,
    marginHorizontal: 15,
  },
  imagePlaceholder: {
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    width: '100%',
    height: 240,
  },
  textPlaceholder: {
    width: '85%',
    height: 8,
    borderRadius: 4,
    marginStart: 8,
    backgroundColor: '#E0E0E0',
    marginBottom: 6,
  },
  textShortPlaceholder: {
    width: '20%',
    height: 8,
    borderRadius: 4,
    marginStart: 8,
    backgroundColor: '#E0E0E0',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonSmallPlaceholder: {
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    width: '35%',
    marginStart: 8,
    height: 20,
  },
  buttonRoundPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 40,
    backgroundColor: '#E0E0E0',
  },
  informationPlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  usernamePlaceholder: {
    width: '35%',
    height: 8,
    borderRadius: 4,
    marginStart: 14,
    backgroundColor: '#E0E0E0',
  },
  buttonRoundSmallPlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E0E0E0',
    marginLeft: 'auto',
  },
  buttonPlaceholder: {
    backgroundColor: '#E0E0E0',
    borderRadius: 8,
    width: '20%',
    height: 20,
    marginStart: 8,
  },
  buttonSharePlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 2,
    backgroundColor: '#E0E0E0',
    marginLeft: 'auto',
  }
});

export default CardPlaceholder;
