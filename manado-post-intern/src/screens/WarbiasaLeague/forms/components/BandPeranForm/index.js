// @ts-check
/* eslint-disable prettier/prettier */
/* eslint-disable prettier/prettier */
/* eslint-disable no-unused-vars */
/* eslint-disable prettier/prettier */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-shadow */
/* eslint-disable react-native/no-inline-styles */
import { BottomSheetScrollView } from "@gorhom/bottom-sheet"
import { View, Text, TouchableOpacity } from "react-native"
import { theme } from "../../../../../assets"

/** @type {Array<{value: 'vokalis' | 'gitaris' | 'drummer' | 'bassist' | 'pianis', display: string}>} */
const peranList = [
    {value: 'vokalis', display: 'Vokalis'},
    {value: 'gitaris', display: 'Gitaris'},
    {value: 'drummer', display: 'Drummer'},
    {value: 'bassist', display: 'Bassist'},
    {value: 'pianis', display: 'Pianis'},
]

/**
 * @param {{
 *  onModalInputComplete: (kelas: number) => void,
 * }} Props
 */
const PeranForm = ({ onModalInputComplete }) => {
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
            {peranList.map((el, idx) =>
                <TouchableOpacity key={idx} style={{
                        backgroundColor: 'white',
                        margin: 5,
                        paddingLeft: 15,
                        paddingVertical: 12,
                        borderRadius: 8,
                }} onPress={() => onModalInputComplete(el.value)}>
                    <Text style={{
                        fontFamily: theme.fonts.inter.medium,
                        fontSize: 18,
                        color: '#617D97'
                    }}>{el.display}</Text>
                </TouchableOpacity>
            )}
        </BottomSheetScrollView>
    </View>)
}

export default PeranForm