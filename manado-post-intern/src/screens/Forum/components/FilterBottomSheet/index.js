/* eslint-disable prettier/prettier */
import {StyleSheet, Text, View} from 'react-native';
import React, {useState} from 'react';
import {TouchableOpacity} from 'react-native-gesture-handler';
import {IcBack, IcCheckedBox, IcClose, IcNonCheckbox} from '../../assets';

/** @typedef {import('../../StatusTimeline').SortOptions} SortOptions */

/**
 * @param {{
 * onClose: () => void,
 *  onSelectSort: (option: {id: number, label: string, sortKey: SortOptions}) => void,
 *  selectedOption: number | null
 * }} param0
 */
const FilterBottomSheet = ({onClose, onSelectSort, selectedOption}) => {
  const options = [
    {id: 1, label: 'Laporan Terbaru', sortKey: 'postDateNew'},
    {id: 2, label: 'Laporan Terlama', sortKey: 'postDateOld'},
    {id: 3, label: 'Upvote Tertinggi', sortKey: 'upVote'},
    {id: 4, label: 'Downvote Tertinggi', sortKey: 'downVote'},
    {id: 5, label: 'Laporan Anda', sortKey: 'userPosts'},
  ];

  const handleOptionSelect = option => {
    if (onSelectSort) {
      onSelectSort(option); // Panggil fungsi dari parent component
    }
    onClose(); // Tutup BottomSheet
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Sortir</Text>

        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <IcClose />
        </TouchableOpacity>
      </View>

      <View style={styles.separator} />

      {options.map(option => (
        <View key={option.id}>
          <View style={styles.optionButton}>
            <Text style={styles.optionText}>{option.label}</Text>
            <TouchableOpacity
              onPress={() => handleOptionSelect(option)} // Set opsi yang dipilih
            >
              {selectedOption === option.id ? (
                <IcCheckedBox style={styles.optionIcon} />
              ) : (
                <IcNonCheckbox style={styles.optionIcon} />
              )}
            </TouchableOpacity>
          </View>
          <View style={styles.separator} />
        </View>
      ))}
    </View>
  );
};

export default FilterBottomSheet;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  headerTitle: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 17,
  },
  closeButton: {
    position: 'absolute',
    bottom: 18,
    right: 20,
  },
  separator: {
    height: 1,
    backgroundColor: '#ADA5A5',
    marginVertical: 5,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  optionText: {
    fontSize: 16,
    color: '#000',
    fontFamily: 'Inter-Medium',
  },
  optionIcon: {
    marginRight: 5,
  },
});
