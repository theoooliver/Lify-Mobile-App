// Not last version - fix according to team's goals.

import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import Icon from "react-native-vector-icons/AntDesign";
import axios from "axios";
import { auth } from "../../firebaseConfig";

// Replace with your actual backend URL
const BACKEND_URL = "https://lify-app-production.up.railway.app";

// Function to get the auth token from Firebase Auth
const getAuthToken = async () => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User not authenticated");
  }
  return await user.getIdToken();
};

const DietMeals = ({ navigation }: { navigation: any }) => {
  // Meal log inputs
  const [meal, setMeal] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");

  // Instead of a DateTimePicker, we use a text input for the date (YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")}`;
  });

  const [mealLogs, setMealLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch meal logs for the given date
  const fetchMealLogs = async () => {
    setLoading(true);
    try {
      const token = await getAuthToken();
      const response = await axios.get(
        `${BACKEND_URL}/api/diet/mealLog?date=${selectedDate}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setMealLogs(response.data);
    } catch (error) {
      console.error("Error fetching meal logs:", error);
      Alert.alert("Error", "Failed to fetch meal logs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMealLogs();
  }, [selectedDate]);

  // Handle adding a new meal log
  const handleAddMeal = async () => {
    if (!meal || !calories || !protein || !carbs) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }
    try {
      const token = await getAuthToken();
      const mealData = {
        mealType: meal, // You can rename this as needed
        mealId: meal,   // Or generate an ID on the backend if necessary
        servings: 1,    // Default servings value; you could add an input for this if needed
        eatenAt: new Date(selectedDate).toISOString(),
        extraData: {
          calories,
          protein,
          carbs,
        },
      };
      const response = await axios.post(
        `${BACKEND_URL}/api/diet/mealLog`,
        mealData,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );
      Alert.alert("Success", "Meal logged successfully");
      // Clear the input fields
      setMeal("");
      setCalories("");
      setProtein("");
      setCarbs("");
      // Refresh the list of meal logs
      fetchMealLogs();
    } catch (error) {
      console.error("Error logging meal:", error);
      Alert.alert("Error", "Failed to log meal");
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <SafeAreaView style={styles.safeArea}>
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.navigate("DietMain")}
          >
            <Icon name="leftsquareo" size={35} color="#3D8E33" />
          </TouchableOpacity>
          {/* Date Input */}
          <View style={styles.dateDisplay}>
            <Text style={styles.dateText}>Date (YYYY-MM-DD):</Text>
            <TextInput
              style={[styles.input, { width: "40%", textAlign: "center" }]}
              value={selectedDate}
              onChangeText={setSelectedDate}
              placeholder="YYYY-MM-DD"
              keyboardType="numeric"
            />
          </View>
          <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.headerText}>Log a Meal</Text>
            <TextInput
              style={styles.input}
              value={meal}
              onChangeText={setMeal}
              placeholder="Meal Name"
            />
            <TextInput
              style={styles.input}
              value={calories}
              onChangeText={setCalories}
              placeholder="Calories"
              keyboardType="numeric"
            />
            <TextInput
              style={styles.input}
              value={protein}
              onChangeText={setProtein}
              placeholder="Protein"
              keyboardType="numeric"
            />
            <TextInput
              style={styles.input}
              value={carbs}
              onChangeText={setCarbs}
              placeholder="Carbs"
              keyboardType="numeric"
            />
            <Button title="Add Meal" onPress={handleAddMeal} />
            {loading && <ActivityIndicator size="large" color="#3D8E33" />}
            <View style={styles.mealLogsContainer}>
              <Text style={styles.mealLogsTitle}>
                Meal Logs for {selectedDate}:
              </Text>
              {mealLogs.length > 0 ? (
                mealLogs.map((log) => (
                  <View key={log.id} style={styles.mealLogItem}>
                    <Text style={styles.mealLogText}>
                      {log.mealType} - {log.extraData.calories} cal
                    </Text>
                  </View>
                ))
              ) : (
                <Text>No meal logs for this date.</Text>
              )}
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
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    position: "absolute",
    top: 70,
    left: 30,
    zIndex: 1,
  },
  dateDisplay: {
    alignItems: "center",
    marginTop: 70,
    marginBottom: 10,
  },
  dateText: {
    fontSize: 16,
    color: "#333",
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    paddingTop: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: "#f5f5f5",
    width: "80%",
  },
  headerText: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
  },
  mealLogsContainer: {
    marginTop: 20,
    width: "100%",
  },
  mealLogsTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#3D8E33",
    textAlign: "center",
  },
  mealLogItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
  },
  mealLogText: {
    fontSize: 16,
    color: "#3D8E33",
  },
});

export default DietMeals;
