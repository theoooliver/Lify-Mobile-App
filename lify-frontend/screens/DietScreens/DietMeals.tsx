import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  Alert,
} from "react-native";
import Icon from "react-native-vector-icons/AntDesign";
import axios from "axios";
import { auth } from "../../firebaseConfig"; // Ensure Firebase is properly configured

const DietMeals = ({ navigation }: { navigation: any }) => {
  const [meal, setMeal] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [servings, setServings] = useState("");
  const [mealID, setMealID] = useState("");

  // Function to get the auth token
  const getAuthToken = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "User not logged in. Please log in to continue.");
      throw new Error("User not logged in");
    }
    return await user.getIdToken();
  };

  // Function to add a meal
  const addMeal = async () => {
    if (!meal.trim() || !calories || !protein || !carbs || !servings || !mealID) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    if (
      parseFloat(calories) <= 0 ||
      parseFloat(protein) <= 0 ||
      parseFloat(carbs) <= 0 ||
      parseFloat(servings) <= 0
    ) {
      Alert.alert("Error", "Calories, protein, carbs, and servings must be positive numbers.");
      return;
    }

    try {
      const token = await getAuthToken();
      await axios.post(
        `https://lify-app-production.up.railway.app/api/diet/mealLog`,
        {
          mealType: meal.trim(),
          calories: parseFloat(calories),
          protein: parseFloat(protein),
          carbs: parseFloat(carbs),
          servings: parseFloat(servings),
          mealId: mealID.trim(),
          eatenAt: new Date().toISOString(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      Alert.alert("Success", "Meal added successfully.");
      // Clear input fields after adding the meal
      setMeal("");
      setCalories("");
      setProtein("");
      setCarbs("");
      setServings("");
      setMealID("");
    } catch (error) {
      console.error("Error adding meal:", error);
      Alert.alert("Error", "Failed to add meal.");
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <SafeAreaView style={styles.safeArea}>
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrowleft" size={35} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Calendar Button */}
          <TouchableOpacity
            style={styles.calendarButton}
            onPress={() => navigation.navigate("MealDisplay")}
          >
            <Icon name="calendar" size={35} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Input Fields */}
          <ScrollView style={styles.inputContainer}>
            <View style={styles.container}>
              <Text style={styles.label}>Meal:</Text>
              <TextInput style={styles.input} value={meal} onChangeText={setMeal} />

              <Text style={styles.label}>Calories:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={calories}
                onChangeText={setCalories}
              />

              <Text style={styles.label}>Protein:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={protein}
                onChangeText={setProtein}
              />

              <Text style={styles.label}>Carbs:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={carbs}
                onChangeText={setCarbs}
              />

              <Text style={styles.label}>Servings:</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={servings}
                onChangeText={setServings}
              />

              <Text style={styles.label}>Meal ID:</Text>
              <TextInput style={styles.input} value={mealID} onChangeText={setMealID} />

              <Button title="Add Meal" onPress={addMeal} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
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
    backgroundColor: "#3D8E33", // Green background
    padding: 10,
    borderRadius: 5,
  },
  calendarButton: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 1,
    backgroundColor: "#3D8E33", // Green background
    padding: 10,
    borderRadius: 5,
  },
  inputContainer: {
    flex: 1,
    marginTop: 120,
    paddingHorizontal: 20,
  },
  container: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3, // For Android shadow
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 5,
    marginTop: 10,
    backgroundColor: "#FFFFFF",
    width: "100%",
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginTop: 10,
  },
  addButton: {
    backgroundColor: "#3D8E33",
    padding: 15,
    borderRadius: 5,
    marginTop: 20,
    width: "100%",
    alignItems: "center",
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
});

export default DietMeals;