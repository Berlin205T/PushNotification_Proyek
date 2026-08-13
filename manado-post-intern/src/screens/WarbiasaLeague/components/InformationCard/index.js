// @ts-check

import database, { FirebaseDatabaseTypes } from '@react-native-firebase/database'
import { useEffect, useState } from "react"
import { Linking, Text, TouchableOpacity, View } from "react-native"
import { theme } from "../../../../assets"
import SelfAdjustingImage from '../SelfAdjustingImage'
/** @typedef {import("../..").InformationDataElem} InformationDataElem */
/** @typedef {import('../..').WarbiasaLeagueConfig} WarbiasaLeagueConfig */

/**
 * 
 * @param {{warbiasaLeagueConfig: WarbiasaLeagueConfig | null}} Param 
 * @returns 
 */
const InformationCard = ({ warbiasaLeagueConfig }) => {
    const [informations, setInformations] = useState(/** @type {InformationDataElem[]}*/([]))
    const headerBgColor = warbiasaLeagueConfig?.informationCard.headerBgColor
    const headerTextColor = warbiasaLeagueConfig?.informationCard.headerTextColor

    const getLatestInformationData = async () => {
        try {
            const informationDataRef = database().ref(`/warbiasaLeague/config/informationData/data`)
            /** @type {{[key: string]: InformationDataElem}} */
            const informationData = (await informationDataRef.once('value')).val()

            if (!informationData)
                throw new Error('Data is null!')

            console.log(`[WarbiasaLeague/components/InformationCard] got latest data: `, informationData)

            setInformations(Object.keys(informationData).map(el => informationData[el]).filter(el => el.active))
        } catch (err) {
            if (!(err instanceof Error)) {
                console.error('[WarbiasaLeague/components/InformationCard] unknown error getting latest info:', String(err))
                return null
            }

            console.error('[WarbiasaLeague/components/InformationCard] error getting latest info: ', err.message,
                '\n\nstacktrace:', err.stack
            )
            return null
        }
    }

    useEffect(() => {
        console.log(`[WarbiasaLeague/components/InformationCard] mounted, attaching on change listener!`)

        const informationDataVersionRef = database().ref(`/warbiasaLeague/config/informationData/infoDataVersion`)
        /**
         * @param {FirebaseDatabaseTypes.DataSnapshot} data 
         * @param {string | null | undefined} previousChildKey 
         */
        const onValChangeHandler = async (data, previousChildKey) => {
            console.log(`[WarbiasaLeague/components/InformationCard] detected an update in information data!`)
            const dataVersion = await data.val()
            console.log(`[WarbiasaLeague/components/InformationCard] new information data version: `, dataVersion)
            console.log(`[WarbiasaLeague/components/InformationCard] running full information data retrival!`)

            await getLatestInformationData()
        }

        const handler = informationDataVersionRef.on('value', onValChangeHandler)

        return () => {
            console.log(`[WarbiasaLeague/components/InformationCard] unmounting, removing all attached listeners!`)
            informationDataVersionRef.off('value', handler)
        }
    }, [])

    return (informations.length > 0 && <>
        <View style={{
            borderRadius: 16,
            elevation: 8,
            overflow: 'hidden',
            marginHorizontal: 18,
            backgroundColor: 'white',
        }}>
            <View style={{
                backgroundColor: headerBgColor || 'rgb(183, 226, 255)',
                padding: 8,
            }}>
                <Text style={{
                    fontFamily: theme.fonts.inter.medium,
                    color: headerTextColor || 'black',
                }}>Papan Informasi</Text>
            </View>

            {informations.map((info, idx) => <TouchableOpacity
                key={idx}
                style={{ margin: 8, borderRadius: 8, overflow: 'hidden' }}
                onPress={() => Linking.openURL(info.link)}
            >
                <SelfAdjustingImage imageUri={info.content} />
            </TouchableOpacity>)}
        </View>
        <View style={{ height: 15 }} />
    </> || <></>)
}

export default InformationCard