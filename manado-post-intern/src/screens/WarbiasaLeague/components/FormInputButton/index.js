// @ts-check
import React, { useEffect, useState } from "react"
import { Image, Text, TouchableOpacity, View } from "react-native"
import { theme } from "../../../../assets"

/**
 * @param {{
 *  title: string,
 *  containerStyles: import("react-native").StyleProp<import("react-native").ViewStyle>,
 *  placeholder: string,
 *  value: any,
 *  setValue: React.Dispatch<React.SetStateAction<any>>,
 *  validationCallback: (data: any) => boolean,
 *  setValid: React.Dispatch<React.SetStateAction<boolean>>,
 *  onPress: (onModalInputComplete: (result: any) => void) => void,
 *  SuffixComponent?: React.JSX.Element,
 *  PrefixComponent?: React.JSX.Element,
 *  isImage?: boolean,
 * }} Props 
 */
const FormInputButton = ({
    title,
    containerStyles,
    placeholder,
    onPress,
    value,
    setValue,
    validationCallback,
    setValid,
    SuffixComponent,
    PrefixComponent,
    isImage = false,
}) => {
    const [isValid, setIsValid] = useState(false)
    const [isTouched, setIsTouched] = useState(false)

    useEffect(() => {
        //this should only run if the value is already prefilled
        //upon component mount
        if (value === '' || value === -1)
            return

        const validationCheck = validationCallback(value);

        if (validationCheck && !isValid) setIsValid(true)
        else if (!validationCheck && isValid) setIsValid(false)
    }, [])

    useEffect(() => setValid(isValid), [isValid])

    return (<TouchableOpacity
        style={containerStyles}
        onPress={() => {
            onPress(result => {
                setIsTouched(true)
                const validationCheck = validationCallback(result)

                if (validationCheck && !isValid)
                    setIsValid(true)
                else if (!validationCheck && isValid)
                    setIsValid(false)

                setValue(result)
            })
        }}>
        <Text style={{
            fontFamily: theme.fonts.inter.regular,
            color: '#617D97'
        }}>{title}</Text>
        <View style={{
            backgroundColor: '#E7F0F5',
            borderRadius: 8,
            marginBottom: 15,
            borderWidth: isTouched ? isValid ? 0 : 1 : 0,
            borderColor: isTouched ? isValid ? undefined : 'red' : undefined,
            flexDirection: 'row',
            alignItems: 'center',
        }}>
            {
                !isImage ? <>
                    {PrefixComponent && PrefixComponent}
                    <View style={{ margin: 0, flex: 1, }}>
                        <Text numberOfLines={1} style={{
                            fontFamily: theme.fonts.inter.regular,
                            // color: value === '' ? '#617D97' : isValid ? 'black' : value.length > 0 ? 'red' : 'black',
                            color: isTouched ? isValid ? 'black' : value.length > 0 ? 'red' : 'black' : '#617D97',
                            padding: 15,
                            paddingLeft: 7,
                            paddingVertical: 7,
                        }}>{value === '' || value === -1 ? placeholder : value}</Text>
                    </View>
                    {SuffixComponent && SuffixComponent}
                </> :
                    <View style={{ height: 250, justifyContent: 'center', alignItems: 'center', flex: 1 }}>{
                        value === '' &&
                        <Text style={{
                            fontFamily: theme.fonts.inter.regular,
                            color: isTouched ? isValid ? 'black' : value.length > 0 ? 'red' : 'black' : '#617D97',
                        }}>{placeholder}</Text> ||
                        <Image source={{ uri: value }} style={{ width: '100%', height: '100%', resizeMode: 'contain' }} />
                    }</View>
            }
        </View>
    </TouchableOpacity>)
}

export default FormInputButton