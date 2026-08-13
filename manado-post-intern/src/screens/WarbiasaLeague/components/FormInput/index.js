// @ts-check
import { Text, View, TextInput as TInput } from "react-native"
import { theme } from "../../../../assets"
import React, { useEffect, useState } from "react"

/**
 * @param {{
 *  title: string,
 *  textBoxStyles?: import("react-native").StyleProp<import("react-native").ViewStyle>,
 *  placeholder: string,
 *  value: string,
 *  setValue: React.Dispatch<React.SetStateAction<string>>,
 *  validationCallback: (text: string) => boolean,
 *  setValid: React.Dispatch<React.SetStateAction<boolean>>,
 *  onPress?: () => void,
 *  SuffixComponent?: React.JSX.Element,
 *  PrefixComponent?: React.JSX.Element
 *  multiline?: boolean
 * }} Props 
 */
const FormInput = ({
    title,
    textBoxStyles,
    placeholder,
    value,
    setValue,
    validationCallback,
    setValid,
    SuffixComponent,
    PrefixComponent,
    multiline = false
}) => {
    const [isValid, setIsValid] = useState(false)
    const [isTouched, setIsTouched] = useState(false)

    useEffect(() => {
        //this should only run if the value is already prefilled
        //upon component mount
        if (value === '')
            return

        const validationCheck = validationCallback(value);

        if (validationCheck && !isValid) setIsValid(true)
        else if (!validationCheck && isValid) setIsValid(false)
    }, [])

    useEffect(() => setValid(isValid), [isValid])

    return (<>
        <Text style={{
            fontFamily: theme.fonts.inter.regular,
            color: '#617D97'
        }}>{title}</Text>
        <View style={[
            {
                backgroundColor: '#E7F0F5',
                borderRadius: 8,
                marginBottom: 15,
                borderWidth: isTouched ? isValid ? 0 : 1 : 0,
                borderColor: isTouched ? isValid ? undefined : 'red' : undefined,
                flexDirection: 'row',
                alignItems: 'center',
            },
            textBoxStyles
        ]}>
            {PrefixComponent && PrefixComponent}
            <TInput
                style={{
                    fontFamily: theme.fonts.inter.regular,
                    color: isTouched ? isValid ? 'black' : value.length > 0 ? 'red' : 'black' : 'black',
                    padding: 15,
                    paddingLeft: 7,
                    paddingVertical: 7,
                    margin: 0,
                    flex: 1,
                }}
                placeholderTextColor={'#617D97'}
                placeholder={placeholder}
                value={value}
                onChangeText={e => {
                    const validationCheck = validationCallback(e);

                    if (validationCheck && !isValid) setIsValid(true)
                    else if (!validationCheck && isValid) setIsValid(false)

                    setValue(e)
                }}
                onFocus={_ => {
                    if (!isTouched)
                        setIsTouched(true)
                }}
                multiline={multiline}
                numberOfLines={multiline ? 5 : 1}
                textAlignVertical={multiline ? 'top' : 'auto'}
            />
            {SuffixComponent && SuffixComponent}
        </View>
    </>)
}

export default FormInput