// @ts-check

import { useCallback, useState } from "react"
import { Text, TouchableOpacity, View } from "react-native"

/**
 * @param {{
 * isLinkValid: boolean,
 * onConfirm: () => Promise<boolean>,
 * onClose: () => void,
 * }} Props
 */
const VerificationModal = ({ isLinkValid, onConfirm, onClose }) => {
    const [modalContent, setModalContent] = useState(/** @type {'confirm' | 'success' | 'cancelled'} */('confirm'))

    const handleCancel = useCallback(() => {
        setModalContent('cancelled')
    }, [])

    const handleConfirm = useCallback(async () => {
        if (!await onConfirm())
            return setModalContent('cancelled')

        setModalContent('success')
    }, [onConfirm])

    const handleCloseModal = useCallback(() => {
        onClose()
    }, [onClose])

    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', }}>
        <View style={{
            backgroundColor: 'white',
            marginHorizontal: 24,
            borderRadius: 20,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
            elevation: 5,
        }}>
            {modalContent === 'confirm' && <>
                <View style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: '#4FC3F7',
                    justifyContent: 'center',
                    alignItems: 'center',
                    position: 'absolute',
                    top: -40,
                }}>
                    <Text style={{ color: 'white', fontSize: 50, fontWeight: 'bold', lineHeight: 55, }}>?</Text>
                </View>

                <Text style={{
                    fontSize: 24,
                    fontWeight: 'bold',
                    color: '#4FC3F7',
                    marginVertical: 16,
                    marginTop: 48,
                }}>Verifikasi link</Text>

                <Text style={{
                    fontSize: 16,
                    color: '#333',
                    textAlign: 'center',
                    marginBottom: 25,
                    lineHeight: 24,
                    paddingHorizontal: 24,
                }}>Apakah anda yakin ingin menggunakan link yang digunakan?</Text>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, paddingBottom: 12 }}>
                    <TouchableOpacity style={{
                        paddingVertical: 10,
                        borderRadius: 20,
                        borderWidth: 1.5,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderColor: '#F44336',
                        marginRight: 8,
                        flex: 1,
                    }} onPress={handleCancel}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#F44336', }}>Tidak</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={{
                            paddingVertical: 10,
                            borderRadius: 20,
                            borderWidth: 1.5,
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderColor: !isLinkValid ? '#b0bec5' : '#4CAF50',
                            flex: 1,
                        }}
                        onPress={handleConfirm}
                        disabled={!isLinkValid}>
                        <Text style={{
                            fontSize: 16,
                            fontWeight: 'bold',
                            color: !isLinkValid ? '#b0bec5' : '#4CAF50',
                        }}>Ya</Text>
                    </TouchableOpacity>
                </View>
            </>}

            {modalContent === 'success' && <>
                <View style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: '#4CAF50',
                    justifyContent: 'center',
                    alignItems: 'center',
                    position: 'absolute',
                    top: -40,
                }}>
                    <Text style={{ color: 'white', fontSize: 50, fontWeight: 'bold', lineHeight: 55, }}>✓</Text>
                </View>

                <Text style={{
                    fontSize: 24,
                    fontWeight: 'bold',
                    color: '#4CAF50',
                    marginVertical: 16,
                    marginTop: 48,
                }}>Berhasil</Text>

                <Text style={{
                    fontSize: 16,
                    color: '#333',
                    textAlign: 'center',
                    marginBottom: 25,
                    lineHeight: 22,
                }}>Link telah berhasil diverifikasi.</Text>

                <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingBottom: 12 }}>
                    <TouchableOpacity style={{
                        paddingVertical: 10,
                        borderRadius: 20,
                        backgroundColor: '#ffffffff',
                        flex: 1,
                        borderWidth: 1, // 
                        borderColor: '#0288d1ff',
                        justifyContent: 'center',
                        alignItems: 'center',
                    }} onPress={handleCloseModal}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#898484ff', }}>Tutup</Text>
                    </TouchableOpacity>
                </View>
            </>}

            {modalContent === 'cancelled' && <>
                <View style={{
                    width: 80,
                    height: 80,
                    borderRadius: 40,
                    backgroundColor: '#F44336',
                    justifyContent: 'center',
                    alignItems: 'center',
                    position: 'absolute',
                    top: -40,
                }}>
                    <Text style={{ color: 'white', fontSize: 50, fontWeight: 'bold', lineHeight: 55, }}>×</Text>
                </View>

                <Text style={{
                    fontSize: 24,
                    fontWeight: 'bold',
                    color: '#F44336',
                    marginVertical: 16,
                    marginTop: 48,
                }}>Dibatalkan</Text>

                <Text style={{
                    fontSize: 16,
                    color: '#333',
                    textAlign: 'center',
                    marginBottom: 25,
                    lineHeight: 22,
                }}>Anda telah membatalkan verifikasi link.</Text>

                <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingBottom: 12 }}>
                    <TouchableOpacity style={{
                        paddingVertical: 10,
                        borderRadius: 20,
                        borderWidth: 1, // 
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: '#ffffffff',
                        flex: 1,
                        borderColor: '#0288d1ff',
                    }} onPress={handleCloseModal}>
                        <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#898484ff', }}>Tutup</Text>
                    </TouchableOpacity>
                </View>
            </>}
        </View>
    </View>
}

export default VerificationModal