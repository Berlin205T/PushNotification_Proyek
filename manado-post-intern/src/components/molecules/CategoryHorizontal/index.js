// @ts-check
import { StyleSheet, View } from 'react-native'
import React from 'react'
import Categories from '../../atoms/Categories'
/** @typedef {import('../../../api').Tag} Tag */

// const categories = ['Pariwisata', 'Daerah', 'Manado']

/** @param {{ categories: Tag[], onTagPress: (tag: string) => void }} Props */
const CategoryHorizontal = ({ categories, onTagPress }) => {
  return <View style={styles.categoriesContainer}>
    {categories?.map((category, i) => <Categories
      key={i}
      item={category.name}
      onPress={tag => onTagPress(tag)}
    />)}
  </View>
}

export default CategoryHorizontal

const styles = StyleSheet.create({
  categoriesContainer: {
    flexWrap: 'wrap',
    flexDirection: 'row',
    flex: 1,
  },
})
