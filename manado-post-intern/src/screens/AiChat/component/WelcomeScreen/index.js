import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import PreviousHistory from '../PreviousHistory'

const WelcomeScreen = ({onPromptSelected, hidePrompts}) => {
  const prompts = [
    // Space at the end of each prompt to ensure the rightmost letter won't be clipped off as the result
    // of using the italic font style
    'Apa saja berita terbaru pada hari ini? ',
    'Ada update terkini soal harga beras? ',
    'Prakiraan cuaca hari ini di Sulawesi Utara. ',
  ];

  return (
    <View style={styles.welcomeContainer}>
      {/* Bagian Atas: Judul & Prompt */}
      <View style={styles.topSection}>
        <View style={styles.welcomeTextContainer}>
          <Text style={styles.welcomeTitle}>
            Apa yang <Text style={styles.welcomeBlueText}>torang</Text> boleh{' '}
            <Text style={styles.welcomeBlueText}>bantu</Text>?
          </Text>
        </View>
        {!hidePrompts && (
          <View style={styles.promptButtonsContainer}>
            {prompts.map((prompt, index) => (
              <TouchableOpacity
                key={index}
                style={styles.promptButton}
                onPress={() => onPromptSelected(prompt)}>
                <Text style={styles.promptButtonText}>{prompt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* Bagian Bawah: Riwayat */}
      {/* PreviousHistory is now rendered in parent */}
    </View>
    
  );
};

const styles = StyleSheet.create({
  welcomeContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 80,
  },
  topSection: {
    flex: 1, 
  },
  welcomeTextContainer: {
    marginBottom: 40,
  },
  welcomeTitle: {
    fontSize: 38,
    fontWeight: '300',
    color: '#246DAD',
    lineHeight: 44,
  },
  welcomeBlueText: {
    color: '#246DAD',
    fontWeight: '600',
  },
  promptButtonsContainer: {
    marginTop: 30,
  },
  promptButton: {
    backgroundColor: '#BBE0F5',
    borderRadius: 12,
    paddingVertical: 15,
    paddingLeft: 18,
    paddingRight: 15,
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  promptButtonText: {
    color: '#3B79AE',
    fontSize: 15,
    fontStyle: 'italic',
  },

});

export default WelcomeScreen;
