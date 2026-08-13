// @ts-check

import { BottomSheetScrollView } from "@gorhom/bottom-sheet"
import { View, Text, TouchableOpacity } from "react-native"
import { theme } from "../../../../../assets"

/**
 * @param {{
 *  onModalInputComplete: (kelas: number) => void,
 * }} Props
 */
const KelasForm = ({ onModalInputComplete }) => {
    return (<View style={{
        flex: 1,
        padding: 18,
        paddingBottom: 0,
    }}>
        <Text style={{
            fontFamily: theme.fonts.inter.bold,
            color: 'black',
            fontSize: 24,
        }}>Kelas</Text>

        <BottomSheetScrollView style={{ backgroundColor: '#DFE8F5', flex: 1, borderRadius: 8, marginVertical: 15 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((el, idx) =>
                <TouchableOpacity key={idx} style={{
                    backgroundColor: 'white',
                    margin: 5,
                    paddingLeft: 15,
                    paddingVertical: 12,
                    borderRadius: 8,
                }} onPress={() => onModalInputComplete(el)}>
                    <Text style={{
                        fontFamily: theme.fonts.inter.medium,
                        fontSize: 18,
                        color: '#617D97'
                    }}>{el} - {el < 7 ? 'Sekolah Dasar' : el < 10 ? 'Sekolah Menengah Pertama' : 'Sekolah Menengah Atas/Kejuruan'}</Text>
                </TouchableOpacity>
            )}
        </BottomSheetScrollView>
    </View>)
}

export default KelasForm