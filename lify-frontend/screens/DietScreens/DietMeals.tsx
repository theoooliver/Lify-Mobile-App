import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import axios from "axios";
import { auth } from "../../firebaseConfig";
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from "../../styles/StyleSystem";

const DietMeals = ({ navigation }: { navigation: any }) => {
  const [meal, setMeal] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [servings, setServings] = useState("");
  const [mealID, setMealID] = useState("");
  const [loading, setLoading] = useState(false);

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

    setLoading(true);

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
      Alert.alert(
        "Success", 
        "Meal added successfully.", 
        [
          {
            text: "View Meal Log",
            onPress: () => navigation.navigate("MealDisplay"),
          },
          {
            text: "Add Another",
            onPress: () => {
              // Clear input fields after adding the meal
              setMeal("");
              setCalories("");
              setProtein("");
              setCarbs("");
              setServings("");
              setMealID("");
            },
          },
        ]
      );
    } catch (error) {
      console.error("Error adding meal:", error);
      Alert.alert("Error", "Failed to add meal.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header with gradient */}
          <LinearGradient
            colors={[COLORS.primaryDark, COLORS.primary]}
            style={styles.header}
          >
            <View style={styles.headerContent}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
              >
                <FontAwesome name="arrow-left" size={24} color={COLORS.text.onPrimary} />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Add Meal</Text>
              <TouchableOpacity
                style={styles.calendarButton}
                onPress={() => navigation.navigate("MealDisplay")}
              >
                <FontAwesome name="calendar" size={24} color={COLORS.text.onPrimary} />
              </TouchableOpacity>
            </View>
          </LinearGradient>

          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
            <View style={styles.formCard}>
              <View style={styles.inputGroup}>
                <MaterialCommunityIcons name="food" size={24} color={COLORS.primary} style={styles.inputIcon} />
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Meal Name</Text>
                  <TextInput 
                    style={styles.input} 
                    value={meal} 
                    onChangeText={setMeal}
                    placeholder="e.g., Breakfast, Lunch, Snack"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <MaterialCommunityIcons name="fire" size={24} color={COLORS.primary} style={styles.inputIcon} />
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Calories</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={calories}
                    onChangeText={setCalories}
                    placeholder="kcal"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <MaterialCommunityIcons name="food-steak" size={24} color={COLORS.primary} style={styles.inputIcon} />
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Protein</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={protein}
                    onChangeText={setProtein}
                    placeholder="grams"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <MaterialCommunityIcons name="bread-slice" size={24} color={COLORS.primary} style={styles.inputIcon} />
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Carbs</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={carbs}
                    onChangeText={setCarbs}
                    placeholder="grams"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <MaterialCommunityIcons name="silverware-fork-knife" size={24} color={COLORS.primary} style={styles.inputIcon} />
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Servings</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={servings}
                    onChangeText={setServings}
                    placeholder="number of servings"
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <MaterialCommunityIcons name="identifier" size={24} color={COLORS.primary} style={styles.inputIcon} />
                <View style={styles.inputWrapper}>
                  <Text style={styles.label}>Meal ID</Text>
                  <TextInput 
                    style={styles.input} 
                    value={mealID} 
                    onChangeText={setMealID}
                    placeholder="unique identifier (optional)"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.addButton}
                onPress={addMeal}
                disabled={loading}
              >
                <LinearGradient
                  colors={[COLORS.primary, COLORS.primaryDark]}
                  style={styles.buttonGradient}
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.text.onPrimary} />
                  ) : (
                    <>
                      <MaterialCommunityIcons name="plus" size={24} color={COLORS.text.onPrimary} />
                      <Text style={styles.addButtonText}>Add Meal</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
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
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.l,
  },
  headerTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text.onPrimary,
  },
  backButton: {
    padding: SPACING.xs,
  },
  calendarButton: {
    padding: SPACING.xs,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.l,
  },
  formCard: {
    ...COMPONENTS.card,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 16,
    padding: SPACING.l,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  inputIcon: {
    marginRight: SPACING.m,
  },
  inputWrapper: {
    flex: 1,
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  input: {
    ...TYPOGRAPHY.body1,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    padding: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addButton: {
    marginTop: SPACING.l,
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.m,
  },
  addButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.s,
  },
});

export default DietMeals;