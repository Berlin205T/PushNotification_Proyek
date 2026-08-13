import { Image, View, StyleSheet, Text, Dimensions, BackHandler } from 'react-native';
import React, { useState, useEffect } from 'react';
import { IcBack, theme } from '../../../../assets';
import { Pressable, TouchableOpacity } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ConfirmDialog from '../ConfirmDialog';

const TopBar = () => {
  const navigation = useNavigation();
  const [showExitDialog, setShowExitDialog] = useState(false);

  const handleBackPress = () => {
    setShowExitDialog(true);
    return true; // Prevent default back action
  };

  useFocusEffect(
    React.useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', handleBackPress);
      return () => subscription.remove();
    }, [])
  );

  return (
    <>
      <View style={styles.container}>
        <View style={styles.topContainer}>
          {/* Back Button */}
          <Pressable
            onPress={handleBackPress}
            style={styles.backButton}>
            <IcBack />
          </Pressable>

          <Text style={styles.title}>ChatMPT</Text>

          <View style={styles.topActionContainer} />
        </View>
      </View>

      {showExitDialog && (
        <ConfirmDialog
          variant="leaveChat"
          title="Apakah anda yakin ingin keluar?"
          confirmText="Keluar"
          cancelText="Tetap Disini"
          onConfirm={() => {
            setShowExitDialog(false);
            navigation.goBack();
          }}
          onCancel={() => setShowExitDialog(false)}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: theme.colors.white,
    paddingVertical: 14,
    elevation: 5,
    shadowColor: 'rgba(0,0,0,0.5)',
  },
  topContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backButton: {
    paddingRight: 8,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    fontFamily: 'Roboto',
    color: '#246DAD',
  },
  topActionContainer: {
    width: 32, 
  },
});

export default TopBar;