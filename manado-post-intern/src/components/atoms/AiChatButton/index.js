// @ts-check

import React, { useContext, useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Modal,
  Text,
} from 'react-native';
import { IcAiChat, theme } from '../../../assets';
import { AuthContext } from '../../../context/AuthContext';
import { useNavigation } from '@react-navigation/native';
/** @typedef {import('../../../routes').HomeBottomTabRouteParams} HomeBottomTabRouteParams */
/** @typedef {import('@react-navigation/bottom-tabs').BottomTabNavigationProp<HomeBottomTabRouteParams>} NavigationProp */

/** @param {{navigation: NavigationProp}} Props */
const AiChatButton = ({ navigation }) => {
  const { mpUser } = useContext(AuthContext);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);

  const handlePress = () => {
    if (mpUser?.subscription?.isExpired) {
      setShowSubscriptionModal(true);
    } else {
      navigation.getParent()?.navigate('AiChat');
    }
  };

  const hideModal = () => {
    setShowSubscriptionModal(false);
  }

  return (<>
    <TouchableOpacity style={styles.button} onPress={handlePress}>
      <View style={styles.iconWrapper}>
        <IcAiChat />
      </View>
    </TouchableOpacity>

    <Modal
      transparent={true}
      visible={showSubscriptionModal}
      animationType="fade"
      onRequestClose={() => setShowSubscriptionModal(false)}>
      <TouchableOpacity style={styles.subscriptionOverlay} onPress={hideModal}>
        <View style={styles.subscriptionContent}>
          <Text style={{ color: 'black', textAlign: 'center' }}>
            Anda perlu berlangganan MP Digital Premium untuk menggunakan fitur
            ini
          </Text>
          <TouchableOpacity
            onPress={() => navigation.getParent()?.navigate('Subscription')}
            style={styles.subscribeButton}>
            <Text style={{ color: 'white' }}>Berlangganan Sekarang</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  </>);
};

export default AiChatButton;

const styles = StyleSheet.create({
  button: {
    marginRight: 10,
    marginBottom: 5,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#1463AB',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 6,
      },
      android: {
        elevation: 10,
        shadowColor: '#1463AB',
      },
    }),
  },
  iconWrapper: {
    width: 80,
    height: 80,
    // borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subscriptionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subscriptionContent: {
    width: 300,
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    alignItems: 'center',
  },
  subscribeButton: {
    marginTop: 15,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#005AAC',
    borderRadius: 5,
  },
});
