import React from 'react';
import { SafeAreaView, View, ScrollView, Image, Text, TouchableOpacity, StyleSheet } from 'react-native';

function LoginScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView}>
        <Image
          source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/b2feceb8-7223-44c8-8271-ee32e1663cfd" }}
          resizeMode={"stretch"}
          style={styles.image}
        />
        <Text style={styles.label}>
          {"Username"}
        </Text>
        <View style={styles.centeredView}>
          <View style={styles.inputBox} />
        </View>
        <Text style={styles.label}>
          {"Password"}
        </Text>
        <View style={styles.centeredView}>
          <View style={styles.inputBox} />
        </View>
        <TouchableOpacity
          style={styles.button}
          onPress={() => alert('Pressed!')}
        >
          <Text style={styles.buttonText}>
            {"Log in"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollView: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingTop: 79,
  },
  image: {
    height: 363,
    marginBottom: 38,
    marginHorizontal: 6,
  },
  label: {
    color: "#000000",
    fontSize: 15,
    marginLeft: 62,
  },
  centeredView: {
    alignItems: "center",
  },
  inputBox: {
    width: 282,
    height: 51,
    backgroundColor: "#FFFFFF",
    borderColor: "#3D8E33",
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 20,
  },
  button: {
    alignItems: "center",
    backgroundColor: "#3D8E33",
    borderColor: "#3D8E33",
    borderRadius: 33,
    borderWidth: 1,
    paddingVertical: 22,
    marginHorizontal: 40,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 24,
  },
});

export default LoginScreen;