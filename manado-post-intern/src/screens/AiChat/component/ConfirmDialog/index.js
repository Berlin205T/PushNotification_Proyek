import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Dimensions} from 'react-native';

const ConfirmDialog = ({
  title,
  onConfirm,
  onCancel,
  confirmText,
  cancelText,
  variant = 'newChat', // 'newChat' or 'leaveChat'
}) => {
  const confirmButtonStyle = variant === 'leaveChat' 
    ? styles.dialogBtnLeaveChat 
    : styles.dialogBtnNewChat;
  
  const confirmTextStyle = variant === 'leaveChat'
    ? styles.dialogBtnLeaveChatText
    : styles.dialogBtnNewChatText;

  const titleStyle = variant === 'leaveChat'
    ? [styles.dialogTitle, styles.dialogTitleLeaveChat]
    : styles.dialogTitle;

  return (
    <View style={styles.dialogOverlay}>
      <View style={styles.dialog}>
        <Text style={titleStyle}>{title}</Text>
        <View style={styles.dialogButtons}>
          <TouchableOpacity
            style={confirmButtonStyle}
            onPress={onConfirm}>
            <Text style={confirmTextStyle}>{confirmText}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.dialogBtnSecondary}
            onPress={onCancel}>
            <Text style={styles.dialogBtnSecondaryText}>{cancelText}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  dialogOverlay: {
    position: 'absolute',
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  dialog: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingBottom: 13,
    width: '90%',
    alignItems: 'center',
  },
  dialogTitle: {
    fontSize: 22,
    paddingVertical: 20,
    marginVertical: 30,
    textAlign: 'center',
    color: '#246DAD',
    lineHeight: 24,
  },
  dialogTitleLeaveChat: {
    textAlign: 'center',
    width: '100%',
    paddingHorizontal: 40,
  },
  dialogButtons: {
    width: '100%',
    gap: 8,
  },
  // New Chat variant
  dialogBtnNewChat: {
    backgroundColor: '#ffffffff',
    borderRadius: 8,
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#A3BFF4',
  },
  dialogBtnNewChatText: {
    color: '#5d85a8ce',
    fontWeight: '600',
    fontSize: 15,
  },
  // Leave Chat variant
  dialogBtnLeaveChat: {
    backgroundColor: '#FFE4E4', 
    borderRadius: 10,
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center', 
    borderWidth: 1, 
    borderColor: '#F4A3A3',
  },
  dialogBtnLeaveChatText: {
    color: '#FE8888',
    fontWeight: '600',
    fontSize: 15,
  },
  // Secondary button (common for both)
  dialogBtnSecondary: {
    backgroundColor: '#DCEAFF',
    borderRadius: 8,
    paddingVertical: 12,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#83C4FE',
  },
  dialogBtnSecondaryText: {
    color: '#246DAD',
    fontWeight: '600',
    fontSize: 15,
  },
});

export default ConfirmDialog;