// @ts-check

import React from 'react'
import { Image, View } from 'react-native'
import { IMGLottery, IMGLotteryWinner, theme } from '../../../../assets'
import { TextInter } from '../../../../components'

/** @param {{item: {email: string, name: string}[] | null}} Param */
const Lottery = ({ item }) => {
  if (!item)
    return <View></View>

  return (
    <View style={{ paddingHorizontal: 20, paddingVertical: 15, }}>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.MPWhite,
      }}>
        <Image source={IMGLottery} style={{ width: 64, resizeMode: 'contain' }} />

        <View style={{ marginLeft: 16, flex: 1 }}>
          <TextInter style={{ fontFamily: theme.fonts.inter.semiBold, fontSize: 16, color: theme.colors.MPBlue0, }}>
            Selamat Bagi Pemenang Bulan Ini
          </TextInter>

          {item.map((item, index) =>
            <TextInter style={{ fontFamily: theme.fonts.inter.regular, fontSize: 12, color: theme.colors.grey1, marginTop: 8 }} key={index}>
              {`${item.name}\n${item.email}`}
            </TextInter>
          )}
        </View>
      </View>

      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <Image source={IMGLotteryWinner} style={{ marginTop: 16 }} />

        <TextInter style={{
          fontFamily: theme.fonts.inter.regular,
          fontSize: 11,
          color: theme.colors.grey1,
          width: '80%',
          marginTop: 8,
        }}>
          Silahkan mengambil hadiah anda di kantor Graha Pena Manado Post dengan
          membawa smartphone anda dan tanda pengenal.
        </TextInter>
      </View>
    </View >
  )
}

export default Lottery
