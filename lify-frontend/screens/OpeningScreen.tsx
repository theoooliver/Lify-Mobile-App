import React, { useEffect } from 'react';
import { SafeAreaView, ScrollView, Image, Text, StyleSheet } from 'react-native';

function OpeningScreen({ navigation }: { navigation: any }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.navigate('Login');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollView}>
        <Image
          source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/554ac68d-eb86-457a-bdcb-531a1c9575ad" }}
          resizeMode={"contain"}
          style={styles.image}
        />
        <Text style={styles.text}>
          {"Lify"}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#3D8E33",
  },
  scrollView: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: "#3D8E33",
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