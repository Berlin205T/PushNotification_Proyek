import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { IcFrownedGirl, IcTellGirl, IcPrayingGirl, IcCrownWhiteFill } from "../../../../assets";
import NewChatButton from '../NewChatButton';

const ErrorScreen = ({ onRetry, onNewChat, errorType = 'noInternet', onSubscribe }) => {
  const errorContent = {
    noInternet: {
      message: 'Tidak dapat mengakses berita\nPastikan anda terhubung ke internet',
      buttonType: 'retry',
      icon: IcFrownedGirl,
    },
    networkError: {
      message: 'Terdapat kesalahan pada server ketika memproses permintaan anda. Silahkan coba lagi',
      buttonType: 'retry',
      icon: IcFrownedGirl,
    },
    rateLimit: {
      message: 'Maaf, anda sudah mencapai batas tanggapan untuk fitur ini',
      buttonType: 'newChat',
      icon: IcTellGirl,
    },
    subscriptionExpired: {
      message: 'Langganan anda telah berakhir. Silakan berlangganan untuk melanjutkan.',
      buttonType: 'subscribe',
      icon: IcPrayingGirl,
    },
  };

  const content = errorContent[errorType] || errorContent.noInternet;
  const IconComponent = content.icon;

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <IconComponent style={styles.errorIcon}/>
        
        <Text style={styles.message}>
          {content.message}
        </Text>
        
        {content.buttonType === 'newChat' ? (
          <NewChatButton 
            onNewChat={onNewChat}
            buttonStyle={styles.retryButton}
            textStyle={styles.retryButtonText}
            skipConfirmation={true}
          />
        ) : content.buttonType === 'subscribe' ? (
          <TouchableOpacity style={styles.retryButton} onPress={onSubscribe}>
            <View style={styles.rowCenter}>
              <IcCrownWhiteFill style={styles.crownIcon}/>
              <Text style={styles.retryButtonText}>Perpanjang langganan sekarang</Text>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
            <Text style={styles.retryButtonText}>Coba Lagi</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    backgroundColor: '#DFE8ED',
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  message: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
    width: 300,
  },
  retryButton: {
    backgroundColor: '#256196',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 150,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorIcon: {
    marginBottom: 17,
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownIcon: {
    marginRight: 8,
  },
});

export default ErrorScreen;