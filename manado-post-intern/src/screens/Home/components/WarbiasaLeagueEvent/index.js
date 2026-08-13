// @ts-check

import database from '@react-native-firebase/database';
import { useEffect, useState } from "react";
import { Image, TouchableOpacity } from "react-native";
import { IMGXpresiParty } from "../../../../assets";
/** @typedef {import("../../../WarbiasaLeague").WarbiasaLeagueConfig} WarbiasaLeagueConfig */

/**
 * @param {{
 *  navigation: any
 * }} Props 
 * @returns 
 */
const WarbiasaLeagueEvent = ({ navigation }) => {
    const [imageUrl, setImageUrl] = useState(/** @type {string | null} */(null))

    const onComponentMount = async () => {
        console.log('[Home/components/WarbiasaLeagueEvent] component mounted! getting latest image from server...')

        try {
            /** @type {string | null} */
            const imageUrlData = (await database().ref('/warbiasaLeague/config/homeBannerImageUrl').once('value')).val();

            if (!imageUrlData)
                throw new Error("Can't get latest event image from server config!")

            setImageUrl(imageUrlData)
        } catch (error) {
            if (!(error instanceof Error)) {
                console.error('[Home/components/WarbiasaLeagueEvent] component mount logic unknown error:', error)
                return
            }

            console.error('[Home/components/WarbiasaLeagueEvent] component mount logic error! msg:', error.message)
            console.trace('[Home/components/WarbiasaLeagueEvent] component mount logic error stacktrace:', error.stack)
            return
        }
    }
    useEffect(() => {
        onComponentMount()
    }, [])

    return (
        <TouchableOpacity
            style={{
                flex: 1,
                borderRadius: 16,
                borderColor: '#C1D8DD',
                borderWidth: 1,
                backgroundColor: '#FFFFFF',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 2,
                elevation: 2,
                marginHorizontal: '5%',
                marginBottom: 24,
                height: 137,
                overflow: 'hidden',
            }}
            onPress={() => navigation.getParent()?.navigate('WarbiasaLeague')}
        >
            <Image source={imageUrl ? { uri: imageUrl } : IMGXpresiParty} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
        </TouchableOpacity>
    )
}

export default WarbiasaLeagueEvent;