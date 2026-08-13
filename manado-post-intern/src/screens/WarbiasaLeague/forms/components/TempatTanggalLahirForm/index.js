// @ts-check

import { BottomSheetTextInput } from "@gorhom/bottom-sheet"
import { useState } from "react"
import { View, Text, TouchableOpacity } from "react-native"
import { Calendar } from "react-native-calendars"
import { theme } from "../../../../../assets"

/**
 * @type {{[key: string]: string}}
 */
const monthMapping = {
    '01': 'Januari',
    '02': 'Febuari',
    '03': 'Maret',
    '04': 'April',
    '05': 'Mei',
    '06': 'Juni',
    '07': 'Juli',
    '08': 'Agustus',
    '09': 'September',
    '10': 'Oktober',
    '11': 'November',
    '12': 'Desember',
}

/**
 * @param {{
 *  onModalInputComplete: (data: any) => void,
 * }} Props 
 */
const TempatTanggalLahirForm = ({ onModalInputComplete }) => {
    const [tempat, setTempat] = useState('')
    const [tanggalLahir, setTanggalLahir] = useState('')

    return (<View style={{
        flex: 1,
        padding: 18,
        paddingBottom: 0,
    }}>
        <Text style={{
            fontFamily: theme.fonts.inter.bold,
            color: 'black',
            fontSize: 24,
            marginBottom: 30,
        }}>Tempat dan Tanggal Lahir</Text>

        <Text style={{
            fontFamily: theme.fonts.inter.regular,
            color: '#617D97'
        }}>Tempat:</Text>
        <View style={{
            backgroundColor: '#E7F0F5',
            borderRadius: 8,
            marginBottom: 15,
        }}>
            <BottomSheetTextInput
                style={{
                    fontFamily: theme.fonts.inter.regular,
                    color: 'black',
                    padding: 15,
                    paddingVertical: 7,
                    margin: 0,
                }}
                placeholderTextColor={'#617D97'}
                placeholder='Oxford, Cambridge, Airmadidi Bawah'
                value={tempat}
                onChangeText={e => setTempat(e.replace(/[^\x20-\x7E]/g, ''))}
            />
        </View>

        <Calendar
            // @ts-ignore - wix calendar component typing information doesn't seems to work
            onDayPress={e => setTanggalLahir(e.dateString)}
            enableSwipeMonths={true}
            current={'2007-01-01'}
            markedDates={{ [tanggalLahir]: { selected: true, disableTouchEvent: true } }}
        />

        <TouchableOpacity style={{
            backgroundColor: theme.colors.MPBlue2,
            alignItems: 'center',
            borderRadius: 8,
            margin: 18,
            marginHorizontal: 0,
        }} onPress={() => {
            const tempatTransformed = tempat.trim() === '' ? 'tanpa tempat' : tempat.trim()

            if (tanggalLahir !== '') {
                const tanggal = tanggalLahir.split('-')
                const hari = tanggal[2]
                const bulan = monthMapping[tanggal[1]]
                const tahun = tanggal[0]

                onModalInputComplete(`${tempatTransformed}, ${hari} ${bulan} ${tahun}`)
                return
            }

            onModalInputComplete(`${tempatTransformed}, tanpa tanggal`)
        }}>
            <Text style={{
                fontFamily: theme.fonts.inter.medium,
                color: 'white',
                margin: 15,
                fontSize: 18,
            }}>Simpan</Text>
        </TouchableOpacity>
    </View>)
}

export default TempatTanggalLahirForm