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
        <Icon name="arrowleft" size={35} color="#FFFFFF" />
      </TouchableOpacity>

    <View style={styles.container}>
      <TouchableOpacity
        style={styles.DietMainButtons}
        onPress={() => navigation.navigate("CalorieCalculator")}>
        <Text style={styles.buttonText}>Calorie Calculator</Text>
      </TouchableOpacity>

        <TouchableOpacity
          style={styles.DietMainButtons}
          onPress={() => navigation.navigate("DietMeals")}>
            <Text style={styles.buttonText}>Diet Meals</Text>
        </TouchableOpacity>

      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F5", // Light gray background
  },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 1,
    backgroundColor: "#3D8E33",
    padding: 10,
    borderRadius: 5,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  DietMainButtons: {
    backgroundColor: "#3D8E33",
    padding: 20,
    borderRadius: 10,
    marginTop: 20,
    width: "100%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3, // For Android shadow
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default DietMain;