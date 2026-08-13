import {Image, Pressable, StyleSheet, View} from 'react-native';
import React from 'react';
import {IMGDummyNews, theme} from '../../../../assets';
import {Gap, TextInter} from '../../../../components';
import {useNavigation} from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';

const Card = ({type, item}) => {
  const navigation = useNavigation();
  const handlePress = () => {
    navigation.navigate('MetaDetail', {item});
  };
  return (
    <Pressable style={styles.container} onPress={handlePress}>
      <View style={styles.imageContainer}>
        <Image style={styles.image} source={{uri: item?.thumbnail}} />
        <LinearGradient 
          colors={['rgba(255,255,255,0.0)', 'rgba(0,0,0,0.7)']} // light (top) to dark (bottom)
          locations={[0.5, 1]} // 0.5 means the dark color starts at 50% from the top
          style={StyleSheet.absoluteFill}>
          <TextInter style={styles.label}>{item?.site_name}</TextInter>
        </LinearGradient>
      </View>
    </Pressable>
  );
};

export default Card;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.white,
    margin: 4,
    borderRadius: 10,
    elevation: 5,
    shadowColor: 'rgba(1, 36, 69, 0.3)',
    overflow: 'hidden'
  },
  imageContainer: {
    flex: 6,
    height: 85,
  },
  image: {
    borderRadius: 4,
    height: '100%',
    width: '100%',
  },
  label: {
    position: 'absolute',
    bottom: 0,
    fontSize: 10,
    color: theme.colors.fontLight,
    fontFamily: theme.fonts.inter.semiBold,
    width: '100%',
    textAlign: 'center',
    marginBottom: 3,
  },
  button: {
    flex: 1,
    backgroundColor: '#EAEAEA',
    alignItems: 'center',
    borderRadius: 3,
  },
  primary: {
    backgroundColor: theme.colors.MPBlue1,
    color: theme.colors.fontLight,
  },
  buttonLabel: {
    fontFamily: theme.fonts.inter.medium,
    fontSize: 10,
    color: theme.colors.MPBlue1,
  },
});
