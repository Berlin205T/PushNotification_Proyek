// @ts-check

import React, { memo } from "react"
import { StatusBar as SB, View, } from "react-native"
import LinearGradient from "react-native-linear-gradient"
import { useSafeAreaInsets } from "react-native-safe-area-context"

/**
 * @param {{
 *  backgroundColor: import("react-native").ColorValue | undefined, 
 *  barStyle: import("react-native").StatusBarStyle | undefined
 * }} Props
 */
const _StatusBar = ({ backgroundColor = 'black', barStyle = 'dark-content' }) => {
    const insets = useSafeAreaInsets()

    return <View style={{ height: backgroundColor === 'transparent' ? 0 : insets.top, backgroundColor }}>
        <SB
            animated={true}
            barStyle={backgroundColor === 'transparent' ? 'light-content' : barStyle}
            translucent={true}
        />
        {backgroundColor === 'transparent' && <View
            style={{
                backgroundColor: 'rgba(0, 0, 0, 0.375)',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: insets.top,
                zIndex: 9999,
                pointerEvents: 'none',
            }}
        />}
    </View>
}

const StatusBar = memo(_StatusBar)

export default StatusBar