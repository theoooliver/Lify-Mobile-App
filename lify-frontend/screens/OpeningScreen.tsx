import React, { useEffect } from 'react';
import { SafeAreaView, View, Image, Text, StyleSheet } from 'react-native';

function OpeningScreen({ navigation }: { navigation: any }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.navigate('Login');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Image
          source={require('../assets/images/whitelify_logo.png')}
          resizeMode={"contain"}
          style={styles.image}
        />
        <Text style={styles.text}>
          {"Lify"}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#3D8E33",
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: "#3D8E33",
    paddingVertical: 50, // Add padding to center content more vertically
  },
  image: {
    height: 302,
    width: '80%',
    marginBottom: 9,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 48,
    textAlign: "center",
    fontFamily: 'Electrolize-Regular',
  },
});

export default OpeningScreen;