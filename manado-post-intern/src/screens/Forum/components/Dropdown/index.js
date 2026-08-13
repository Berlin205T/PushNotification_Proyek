// @ts-check

import React, { useCallback, useRef, useState } from 'react';
import { FlatList, Modal, Text, TouchableOpacity, View } from 'react-native';
/** @typedef {import('react-native').StyleProp<import('react-native').ViewStyle>} StyleProp */

/**
 * @param {{
 * data: {value: string, label: string}[],
 * onChange: (item: {value: string, label: string}) => void,
 * placeholder: string,
 * style?: StyleProp,
 * placeholderStyle?: any,
 * selectedTextStyle?: any,
 * itemTextStyle?: any,
 * labelField?: string,
 * valueField?: string,
 * }} Props
 */
export default function Dropdown({ data, onChange, placeholder, style, placeholderStyle, selectedTextStyle, itemTextStyle, labelField, valueField }) {
  const [expanded, setExpanded] = useState(false);
  const [value, setValue] = useState('');
  /** @type {React.LegacyRef<View>} */
  const buttonRef = useRef(null);
  const [dropdownAnchorPoint, setDropdownAnchorPoint] = useState({ top: 0, left: 0 })

  const toggleExpanded = useCallback(() => setExpanded(!expanded), [expanded]);

  /** @type {(item: {value: string, label: string}) => void} */
  const onSelect = useCallback(
    item => {
      onChange(item);
      setValue(item.label);
      setExpanded(false);
    }, [onChange]);

  return (
    <View
      ref={buttonRef}
      onLayout={event => {
        if (buttonRef.current) {
          buttonRef.current.measure((x, y, width, height, pageX, pageY) => {
            setDropdownAnchorPoint({
              top: pageY,
              left: pageX
            });
          });
        }
      }}>
      <TouchableOpacity
        style={{
          backgroundColor: '#00599B',
          borderRadius: 4,
          alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: 4,
        }}
        activeOpacity={0.8}
        onPress={toggleExpanded}>
        <Text style={{ fontSize: 15, fontFamily: 'Inter-Bold', color: '#FFFFFF', }}>{value || placeholder}</Text>
      </TouchableOpacity>

      {expanded && <Modal visible={expanded} transparent>
        <TouchableOpacity style={{ backgroundColor: 'rgba(0, 0, 0, 0.1)', flex: 1, }} onPress={() => setExpanded(false)}>
          <View style={{ position: 'absolute', top: dropdownAnchorPoint.top, left: dropdownAnchorPoint.left, }}>
            <View style={{
              backgroundColor: '#00599B',
              padding: 8,
              borderRadius: 6,
            }}>
              <FlatList
                keyExtractor={item => item.value}
                data={data}
                renderItem={({ item }) => <TouchableOpacity
                  activeOpacity={0.8}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.125)',
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 4,
                  }}
                  onPress={() => onSelect(item)}>
                  <Text style={{ color: 'rgba(255, 255, 255, 0.75)', fontSize: 18, }}>{item.label}</Text>
                </TouchableOpacity>}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />} />
            </View>
          </View>
        </TouchableOpacity>
      </Modal>}

    </View>
  );
};
