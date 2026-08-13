// @ts-check

import { View, Text, TouchableOpacity } from "react-native"
import { theme } from "../../../../../assets"

/**
 * @param {{
 *  onModalInputComplete: (data: any) => void,
 *  hideModal: () => void
 * }} Props
 */
const JenisKelaminForm = ({onModalInputComplete, hideModal}) => {
    return (<View style={{
        flex: 1,
        padding: 18,
        paddingBottom: 0,
    }}>
        <Text style={{
            fontFamily: theme.fonts.inter.bold,
            color: 'black',
            fontSize: 24,
        }}>Pilih Jenis Kelamin</Text>

        <TouchableOpacity style={{
            backgroundColor: theme.colors.MPBlue2,
            alignItems: 'center',
            borderRadius: 8,
            margin: 18,
            marginHorizontal: 0,
            marginBottom: 0,
        }} onPress={() => {
            // setJenisKelamin('Laki-laki')
            onModalInputComplete('Laki-laki')
            hideModal()
        }}>
            <Text style={{
                fontFamily: theme.fonts.inter.medium,
                color: 'white',
                margin: 15,
                fontSize: 18,
            }}>Laki-laki</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{
            backgroundColor: theme.colors.MPBlue2,
            alignItems: 'center',
            borderRadius: 8,
            margin: 18,
            marginHorizontal: 0,
        }} onPress={() => {
            // setJenisKelamin('Perempuan')
            onModalInputComplete('Perempuan')
            hideModal()
        }}>
            <Text style={{
                fontFamily: theme.fonts.inter.medium,
                color: 'white',
                margin: 15,
                fontSize: 18,
            }}>Perempuan</Text>
        </TouchableOpacity>
    </View>)
}

export default JenisKelaminForm