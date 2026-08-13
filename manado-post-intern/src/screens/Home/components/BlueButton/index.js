// @ts-check

import database from '@react-native-firebase/database'
import { useEffect, useState } from "react"
import { Linking, TouchableOpacity, View } from "react-native"
import RenderHTML from "react-native-render-html"

/**
 * @typedef {{
 *  active: boolean,
 *  buttonColor: string,
 *  link: string,
 *  textColor: string,
 *  textHtml: string,
 *  version: number,
 * }} BlueButtonConfig
 */

/** @param {{id: string, refPath: string, initConfig: BlueButtonConfig}} Props */
const BlueButton = ({ id, refPath, initConfig }) => {
    const [containerWidth, setContainerWidth] = useState(0)
    const [config, setConfig] = useState(/** @type {BlueButtonConfig | null}*/(initConfig))

    /** @param {import("react-native").LayoutChangeEvent} e */
    const onLayoutHandler = e => {
        const { width } = e.nativeEvent.layout
        // console.log('[Home/components/BlueButton] got container width:', width)

        setContainerWidth(width)
    }

    const getLatestConfig = async () => {
        try {
            const configDataRef = database().ref(refPath)
            /** @type {BlueButtonConfig} */
            const configData = (await configDataRef.once('value')).val()

            if (!configData)
                throw new Error("Data is null!")

            setConfig(configData)
            return null
        } catch (err) {
            if (!(err instanceof Error)) {
                console.error('[Home/components/BlueButton] unknown error getting latest config:', String(err))
                return null
            }

            console.error('[Home/components/BlueButton] error getting latest config: ', err.message,
                '\n\nstacktrace: ', err.stack
            )
            return null
        }
    }

    useEffect(() => {
        console.log('[Home/components/BlueButton] mounted! hooking stuff')

        const versionRef = database().ref(refPath + '/version')
        const handler = versionRef.on('value', async (data, _) => {
            const version = await data.val()

            if (!version)
                return

            console.log('[Home/components/BlueButton] new version: ', version)

            await getLatestConfig()
        })

        return () => {
            console.log('[Home/components/BlueButton] unmounting, removing hooks')
            versionRef.off('value', handler)
        }
    }, [])

    return (!config ? <></> : !config.active ? <></> :
        <TouchableOpacity
            style={{
                borderRadius: 16,
                backgroundColor: config?.buttonColor || '#3eb9ff',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 2,
                elevation: 2,
                marginHorizontal: '5%',
                marginBottom: 24,
                overflow: 'hidden',
            }}
            onLayout={onLayoutHandler}
            onPress={() => {
                if (!config?.link || config.link.length < 1)
                    return console.warn('[Home/components/BlueButton] no link or it\'s empty!')

                Linking.openURL(config.link)
            }}
        >
            <View style={{ marginHorizontal: 15, marginVertical: 20 }}>{
                containerWidth > 0 &&
                <RenderHTML
                    source={{ html: config?.textHtml || 'Selamat Datang di <b>Manado Post!</b>' }}
                    contentWidth={containerWidth}
                    baseStyle={{ fontSize: 16, color: config?.textColor || '#ffffff' }}
                />
            }</View>
        </TouchableOpacity>
    )
}

export default BlueButton