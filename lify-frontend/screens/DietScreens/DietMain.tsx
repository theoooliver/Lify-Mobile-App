import React from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import Icon from "react-native-vector-icons/AntDesign"; // Import the AntDesign icon set

const DietMain = ({ navigation }: { navigation: any }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.navigate("Main")}
      >
        <Icon name="leftsquareo" size={35} color="#3D8E33" />
      </TouchableOpacity>

    <View style={styles.container}>
      <TouchableOpacity
        style={styles.DietMainButtons}
        onPress={() => navigation.navigate("CalorieCalculator")}>
        <Text style={styles.buttonText}>BMR Calculator</Text>
      </TouchableOpacity>

        <TouchableOpacity
          style={styles.DietMainButtons}
          onPress={() => navigation.navigate("DietMeals")}>
            <Text style={styles.buttonText}>Enter Meals</Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    position: "absolute",
    top: 70,
    left: 30,
    zIndex: 1,
  },
  DietMainButtons: {
    backgroundColor: "#4CAF50",
    padding: 40,
    borderRadius: 5,
    marginTop: 20,
    alignSelf: "center",
    position: "static",
    width: "75%",
  },
  buttonText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 22,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  text: {
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default DietMain;