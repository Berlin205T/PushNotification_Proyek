import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { theme, MPVision } from '../../../../assets';
import LinearGradient from 'react-native-linear-gradient';

const MPVisionButton = ({ navigation }) => {
  const handlePress = () => navigation.getParent()?.navigate('MPVision');

  return (
    <View style={styles.container}>
      <TouchableOpacity activeOpacity={0.9} onPress={handlePress}>
        <LinearGradient
          colors={['#1E40AF', '#3B82F6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.card}
        >
          <View style={styles.content}>
            <MPVision width="32" height="32" />
            <View style={styles.divider} />
            <View style={styles.textSection}>
              <Text style={styles.title}>MPVision</Text>
              <Text style={styles.subtitle}>Streaming konten video eksklusif</Text>
            </View>
          </View>
          <Text style={styles.arrow}>›</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  textSection: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: theme.fonts.inter.bold,
    fontSize: 17,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: theme.fonts.inter.medium,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 0,
  },
  arrow: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '300',
    marginRight: -4,
  },
});

export default MPVisionButton;