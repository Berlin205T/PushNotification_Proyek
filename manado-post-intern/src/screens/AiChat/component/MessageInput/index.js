import React, {useState} from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Text
} from 'react-native';
import {IcAiChatSend} from '../../../../assets';

const MessageInput = ({prompt, setPrompt, handleGenerateText, onFocus, onBlur}) => {
  const [inputHeight, setInputHeight] = useState(0);
  const minInputHeight = 40;
  const maxInputHeight = 120;
  const maxLength = 50;
  return (
    <View style={styles.bottomBar}>
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={[
              styles.input,
              {height: Math.max(minInputHeight, inputHeight)},
              {paddingRight: 55}
            ]}
            placeholder="Tanyakan disini"
            placeholderTextColor="#9CA3AF"
            value={prompt}
            onChangeText={setPrompt}
            multiline
            maxLength={maxLength}
            onContentSizeChange={event => {
              setInputHeight(
                Math.min(maxInputHeight, event.nativeEvent.contentSize.height),
              );
            }}
            onFocus={onFocus}
            onBlur={onBlur}
          />
          {/* Character counter inside the input */}
          {prompt.length > 0 && (
            <Text
              style={[
                styles.counterTextInput,
                prompt.length >= maxLength && styles.counterTextWarning
              ]}
            >
              {prompt.length}/{maxLength}
            </Text>
          )}
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleGenerateText}
            disabled={!prompt.trim()}>
            <IcAiChatSend style={styles.sendIcon} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomBar: {
    backgroundColor: '#DFE8ED',
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#DFE8ED',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 15, 
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingLeft: 16,
    paddingRight: 3,
    paddingVertical: Platform.OS === 'android' ? 0 : 6,
    minHeight: 50,
    position: 'relative', // Add this
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    paddingTop: Platform.OS === 'ios' ? 8 : 0,
    paddingBottom: Platform.OS === 'ios' ? 8 : 0,
    paddingRight: 10,
  },
  counterTextInput: {
    position: 'absolute',
    right: 55, // Adjust to fit before the send button
    top: '50%',
    transform: [{ translateY: -8 }], // Adjust -8 to half the fontSize for perfect centering
    fontSize: 12,
    color: '#6B7280',
    backgroundColor: 'transparent',
  },
  sendButton: {
    backgroundColor: '#256196',
    borderRadius: 18,
    paddingLeft: 2,
    justifyContent: 'center',
    margin: 'auto',
    alignItems: 'center',
    width: 48,
    height: 45,
    alignSelf: 'flex-end',
  },
  sendIcon: {
    width: 20,
    height: 20,
    tintColor: '#FFFFFF',
  },
});

export default MessageInput;
