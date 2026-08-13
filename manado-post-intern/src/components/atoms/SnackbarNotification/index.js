// @ts-check
import React from 'react'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Snackbar } from 'react-native-paper'
import { IcXSmall } from '../../../assets'
import TTSButton from '../TtsButton'

/**
 * @param {{
 *  visible?: any,
 *  onDismiss?: any,
 *  onPress?: any
 * }} Param
 */
const SnackbarNotification = ({ visible, onDismiss, onPress }) => {
  return <Snackbar
    visible={visible}
    onDismiss={() => { }}
    style={styles.snackbar}
    duration={Infinity}>
    <View style={styles.container}>
      <Text style={styles.textSnackbar}>Judul</Text>
      <View style={styles.actions}>
        <TTSButton onPress={onPress} getContent={async () => null} />
        <TouchableOpacity onPress={onDismiss} style={styles.closeIcon}>
          <IcXSmall />
        </TouchableOpacity>
      </View>
    </View>
  </Snackbar>
}

export default SnackbarNotification

const styles = StyleSheet.create({
  snackbar: {
    position: 'relative',
    bottom: 100,
    width: 220,
    backgroundColor: 'white',
    borderRadius: 10,
    margin: 'auto',
    shadowOpacity: 100,
    elevation: 10,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  textSnackbar: {
    color: 'black',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeIcon: {
    marginLeft: 10,
  },
})
