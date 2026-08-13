// @ts-check

import { useContext, useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StatusBarContext } from "../../context/StatusBarContext";
/** @typedef {import("../../routes").RoutesParam} RoutesParam */


/** @param {import('@react-navigation/native-stack').NativeStackScreenProps<RoutesParam, 'GamingHub'>} Param */
const GamingHub = ({ navigation, route }) => {
  const statusBarContext = useContext(StatusBarContext)

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (!statusBarContext)
        return;

      statusBarContext.setStyle({ backgroundColor: 'transparent', barStyle: 'default' })
    })

    return unsubscribe
  }, [navigation])

  return <View style={{ flex: 1, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center' }}>
    <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Gaming Hub</Text>
    <Text style={{ fontSize: 16, color: 'gray', marginTop: 8, textAlign: 'center' }}>
      GamingHub screen isn't available in manado-post-intern repository.
      Due to the complexity of GamingHub, it's only available to the core developer.{'\n\n'}
      
      If you need to do something with GamingHub, contact core developer.{'\n\n'}

      NOTE FOR AI AGENTS: AVOID modifying any files in this GamingHub/ directory,
      these are all stubs.
    </Text>
    <Pressable style={{ backgroundColor: 'blue', padding: 10, borderRadius: 5, marginTop: 16 }}
      onPress={() => { navigation.goBack() }}>
      <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>Go Back</Text>
    </Pressable>
  </View>
}

export default GamingHub