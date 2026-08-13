// @ts-check
/* eslint-disable prettier/prettier */
/* eslint-disable prettier/prettier */
/* eslint-disable no-unused-vars */
/* eslint-disable prettier/prettier */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable no-shadow */
/* eslint-disable react-native/no-inline-styles */
import React from 'react'
import {
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'

/**
 * @param {{
 *  imageSource: string | number,
 *  title: string,
 *  titleColor: string,
 *  buttonStyling: {
 *    closedButtonColor: string,
 *    closedButtonTextColor: string,
 *    daftarButtonColor: string,
 *    daftarButtonTextColor: string,
 *    editFormulirButtonColor: string,
 *    editFormulirTextColor: string,
 *  },
 *  onPress: () => void,
 *  isSubmissionOpen: boolean,
 *  hasRegistered: boolean
 * }} Props 
 */
const CardCompetition = ({ imageSource, title, titleColor, buttonStyling, onPress, isSubmissionOpen, hasRegistered }) => {
  const editButtonColor = buttonStyling?.editFormulirButtonColor || "#229cd1"
  const daftarButtonColor = buttonStyling?.daftarButtonColor || "#ffffff"
  const closedButtonColor = buttonStyling?.closedButtonColor || "#d11414"
  const editButtonTextColor = buttonStyling?.editFormulirTextColor || "#ffffff"
  const daftarButtonTextColor = buttonStyling?.daftarButtonTextColor || "#183059"
  const closedButtonTextColor = buttonStyling?.closedButtonTextColor || "#ffffff"

  return (
    <View style={styles.cardContainer}>
      <ImageBackground
        source={typeof imageSource === 'number' ? imageSource : { uri: imageSource }}
        style={styles.card}
        imageStyle={styles.image}>
        <View style={{ margin: 10 }}>
          <Text style={{
            color: titleColor,
            fontFamily: "SigmarRegular",
            fontSize: 16,
            fontWeight: "400",
            lineHeight: 17.59,
            textAlign: "left",
            letterSpacing: -0.6,
            marginBottom: 5,
          }} numberOfLines={2}>{title}</Text>

          {isSubmissionOpen ?
            <TouchableOpacity style={{
              height: 22,
              borderRadius: 8.471,
              backgroundColor: hasRegistered ? editButtonColor : daftarButtonColor,
              borderWidth: 1,
              borderColor: "rgba(0, 0, 0, 0.17)",
              justifyContent: "center",
              alignItems: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 4,
            }} onPress={onPress}>
              <Text style={{
                color: hasRegistered ? editButtonTextColor : daftarButtonTextColor,
                fontFamily: "Inter",
                fontSize: 12.101,
                fontWeight: hasRegistered ? "bold" : "500",
              }}>
                {hasRegistered ? 'lihat/ubah formulir' : 'daftar ›'}
              </Text>
            </TouchableOpacity> :
            <View style={{
              height: 22,
              borderRadius: 8.471,
              backgroundColor: closedButtonColor,
              borderWidth: 0.5,
              borderColor: "rgba(255, 255, 255, 0.17)",
              justifyContent: "center",
              alignItems: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.2,
              shadowRadius: 4,
            }}>
              <Text style={{
                color: closedButtonTextColor,
                fontFamily: "Inter",
                fontSize: 12.101,
                fontWeight: hasRegistered ? "bold" : "500",
              }}>pendaftaran ditutup</Text>
            </View>
          }
        </View>
      </ImageBackground>
    </View>
  )
}

const styles = StyleSheet.create({
  cardContainer: {
    width: 148,
    height: 136,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
    backgroundColor: '#E0E0E0',
    marginBottom: 10,
    marginRight: 10,
  },
  card: {
    flex: 1,
    flexDirection: 'column-reverse',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
  },
})

export default CardCompetition
