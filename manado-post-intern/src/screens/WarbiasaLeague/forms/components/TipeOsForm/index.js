// @ts-check

import { BottomSheetScrollView } from "@gorhom/bottom-sheet"
import { View, Text, TouchableOpacity } from "react-native"
import { theme } from "../../../../../assets"

/** @type {Array<{value: 'android' | 'iOS', display: string}>} */
const osList = [
    {value: 'android', display: 'Google Android (Samsung, Xiaomi, dsb.)'},
    // {value: 'iOS', display: 'Apple iOS/iPadOS (iPhone, iPad)'}
]

/**
 * @param {{
 *  onModalInputComplete: (tipeOs: 'android' | 'iOS') => void,
 * }} Props
 */
const TipeOsForm = ({ onModalInputComplete }) => {
    return (<View style={{
        flex: 1,
        padding: 18,
        paddingBottom: 0,
    }}>
        <Text style={{
            fontFamily: theme.fonts.inter.bold,
            color: 'black',
            fontSize: 24,
        }}>Tipe OS</Text>

        <BottomSheetScrollView style={{ backgroundColor: '#DFE8F5', flex: 1, borderRadius: 8, marginVertical: 15 }}>
            {osList.map((el, idx) =>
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

export default TipeOsForm