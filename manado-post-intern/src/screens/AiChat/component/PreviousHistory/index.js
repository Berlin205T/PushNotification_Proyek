import React from 'react';
import {View, Text, TouchableOpacity, StyleSheet, ActivityIndicator} from 'react-native';

// Terima props: title (judul chat lama), onContinue (fungsi saat tombol ditekan), loading (status loading)
const PreviousHistory = ({title, onContinue, loading, hide}) => {
  if (hide) return null;
  // Always render if loading, otherwise only if title exists
  if (!loading && !title) return null;

  return (
    <View style={styles.historyContainer}>
      <View style={styles.contentWrapper}>
        <View style={styles.textColumn}>
          <Text style={styles.historyLabel}>Riwayat Sebelumnya</Text>
          <View style={styles.historyDivider} />
          {/* Gunakan title dari props, batasi panjangnya agar rapi */}
          <Text style={styles.historyText} numberOfLines={1}>
            {loading ? <ActivityIndicator size="small" color="#FFF" /> : `"${title}"`}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.lanjutkanButton}
          onPress={onContinue}
          disabled={loading || !title} // Disable if loading or no title
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.lanjutkanText}>lanjutkan</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  historyContainer: {
    marginBottom: 10,
    marginHorizontal: 20, // Tambahkan margin kiri kanan biar tidak mepet
    backgroundColor: '#767676',
    borderRadius: 23,
    paddingVertical: 7,
    paddingRight: 5,
    paddingLeft:10
  },
  contentWrapper: {
    flexDirection: 'row',
    alignItems: 'center', // Ubah ke center agar sejajar vertikal
    gap: 10,
  },
  textColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  historyLabel: {
    color: '#fff',
    marginLeft: 10,
    fontWeight: '200',
    marginBottom: 2, // Dikurangi sedikit
    fontSize: 12,
  },
  historyText: {
    color: '#fff',
    fontSize: 14,
    marginLeft: 10,
    fontWeight: 'bold', // Biar lebih jelas
  },
  lanjutkanButton: {
    backgroundColor: '#9C9C9C',
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lanjutkanText: {
    color: '#FFF',
    fontSize: 13,
  },
});

export default PreviousHistory;