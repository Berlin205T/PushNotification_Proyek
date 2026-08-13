// @ts-check
import { Pressable, StyleSheet } from "react-native";
import { Image, View } from "react-native";
import { Gap } from "../../../../components";
import { IcSort, IMGMPTextPrimary, theme } from "../../../../assets";
import { IcBackBlue } from "../../../Forum/assets";
/** @typedef {import("../../../../routes").RoutesParam} RoutesParam */
/** @typedef {import("@react-navigation/native-stack").NativeStackNavigationProp<RoutesParam, 'WarbiasaLeague'>} NavigationProps */

/** @param {{navigation: NavigationProps}} Param */
const TopBar = ({ navigation }) => {
    return (
        <View style={styles.container}>
            <View style={styles.topContainer}>
                <Pressable onPress={() => navigation.goBack()}>
                    <IcBackBlue />
                </Pressable>
                <Image style={styles.image} source={IMGMPTextPrimary} />
                <View style={{ flex: 1 }} />
                <View style={styles.topActionContainer}>
                    <Gap width={24} />
                    <Pressable style={{ paddingRight: 20 }} onPress={() => navigation.navigate('SideMenu')}>
                        <IcSort />
                    </Pressable>
                </View>
            </View>
            <Gap height={15} />
        </View>
    )
}

export default TopBar

const styles = StyleSheet.create({
    container: {
        width: '100%',
        backgroundColor: theme.colors.white,
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
        elevation: 5,
        shadowColor: 'rgba(0,0,0,0.5)',
    },
    topContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    image: {
        width: 139,
        resizeMode: 'contain',
    },
    topActionContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});
