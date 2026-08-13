import React, {useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Modal} from 'react-native';
import {IcMessageSquarePlus} from "../../../../assets";
import ConfirmDialog from '../ConfirmDialog';

const NewChatButton = ({onNewChat, buttonStyle, textStyle, skipConfirmation = false}) => {
  const [showConfirm, setShowConfirm] = useState(false);

  const handlePress = () => {
    if (skipConfirmation) {
      onNewChat();
    } else {
      setShowConfirm(true);
    }
  };

  const handleConfirm = () => {
    setShowConfirm(false);
    onNewChat();
  };

  return (
    <>
      <TouchableOpacity 
        style={[styles.newChatButton, buttonStyle]} 
        onPress={handlePress}
      >
        <Text style={[styles.newChatText, textStyle]}>chat baru </Text>
        <IcMessageSquarePlus style={styles.newChatIcon}/>
      </TouchableOpacity>

      <Modal
        visible={showConfirm}
        transparent={true}
        animationType="none"
        onRequestClose={() => setShowConfirm(false)}
      >
        <ConfirmDialog
          variant="newChat"
          title="Apakah anda ingin memulai percakapan baru?"
          confirmText="Mulai Baru"
          cancelText="Tetap Disini"
          onConfirm={handleConfirm}
          onCancel={() => setShowConfirm(false)}
        />
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  newChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#256196',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  newChatText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '400',
    textTransform: 'lowercase',
  },
  newChatIcon: {
    color: '#DFE8ED',
  },
});

export default NewChatButton;