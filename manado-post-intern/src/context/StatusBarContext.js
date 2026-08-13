//@ts-check

import { createContext, useCallback, useMemo, useState } from "react";
import StatusBar from "../components/atoms/StatusBar";
import { View } from "react-native";

/**
 * @typedef {{
 *  setStyle: (options: {
 *      backgroundColor: import("react-native").ColorValue | undefined, 
 *      barStyle: import("react-native").StatusBarStyle | undefined
 *  }) => void,
 * }} StatusBarContextData
 */

export const StatusBarContext = createContext(
    /** @type {StatusBarContextData | null} */(null)
)

/** @param {{children: React.ReactNode}} Props */
export const StatusBarProvider = ({ children }) => {
    const [style, setStyle] = useState(
        /** 
         * @type {{
         * backgroundColor: import("react-native").ColorValue | undefined, 
         * barStyle: import("react-native").StatusBarStyle | undefined
         * }} 
         */
        ({
            backgroundColor: 'black',
            barStyle: 'light-content'
        })
    )

    const setStatusbarStyle = useCallback(
        /** 
         * @param {{
         * backgroundColor: import("react-native").ColorValue | undefined, 
         * barStyle: import("react-native").StatusBarStyle | undefined
         * }} options
         */
        options => setStyle(options),
        []
    )

    //this ensures that the children are not re-rendered unnecessarily
    const memoizedChildren = useMemo(() => children, [children])

    return <StatusBarContext.Provider value={{ setStyle: setStatusbarStyle }}>
        <View style={{ flexDirection: 'column', flex: 1 }}>
            <StatusBar backgroundColor={style.backgroundColor} barStyle={style.barStyle} />
            {memoizedChildren}
        </View>
    </StatusBarContext.Provider>
}