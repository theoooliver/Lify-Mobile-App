import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from "react-native";
import Icon from "react-native-vector-icons/AntDesign";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import axios from "axios";
import DateTimePicker from "@react-native-community/datetimepicker";
import { auth } from "../../firebaseConfig";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from "../../styles/StyleSystem";

const MealDisplay = ({ navigation }: { navigation: any }) => {
  const [meals, setMeals] = useState<
    { id: string; mealType: string; calories: number; protein: number; carbs: number; fat: number; eatenAt: string }[]
  >([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [totals, setTotals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bmr, setBmr] = useState<number | null>(null);
  const [activityLevel, setActivityLevel] = useState<number | null>(null);
  const [remainingCalories, setRemainingCalories] = useState<number | null>(null);
  const firestore = getFirestore();

  const formattedDate = `${selectedDate.getFullYear()}-${(selectedDate.getMonth() + 1)
    .toString()
    .padStart(2, "0")}-${selectedDate.getDate().toString().padStart(2, "0")}`;

  const fetchMeals = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = auth.currentUser;
      if (!user) {
        setError("User not logged in");
        throw new Error("User not logged in");
      }

      const token = await user.getIdToken();

      const response = await axios.get(
        `https://lify-app-production.up.railway.app/api/diet/mealLog`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeout: 10000,
        }
      );

      if (Array.isArray(response.data)) {
        // Log the entire response to see the structure
        console.log(
          "Full API response structure:",
          response.data.length > 0
            ? JSON.stringify(response.data[0], null, 2)
            : "No meals found"
        );

        const filteredMeals = response.data.filter((meal: { eatenAt: string }) => {
          if (!meal.eatenAt) {
            return false;
          }

          try {
            const mealDate = new Date(meal.eatenAt).toISOString().split("T")[0];
            return mealDate === formattedDate;
          } catch (error) {
            return false;
          }
        });

        // Process the meals to ensure fat property exists and is a number
        const processedMeals = filteredMeals.map((meal: any) => {
          // First check if the meal has a 'foods' array with fat values
          let calculatedFat = 0;
          if (Array.isArray(meal.foods)) {
            calculatedFat = meal.foods.reduce((sum: number, food: any) => {
              // Try to get fat from different possible locations
              const foodFat =
                food.nutrients && typeof food.nutrients.fat === "number"
                  ? food.nutrients.fat
                  : typeof food.fat === "number"
                  ? food.fat
                  : 0;
              return sum + foodFat;
            }, 0);
          }

          // If we successfully calculated fat from foods, use that
          // Otherwise, check direct properties on the meal
          const fatValue =
            calculatedFat > 0
              ? calculatedFat
              : typeof meal.fat === "number"
              ? meal.fat
              : typeof meal.fats === "number"
              ? meal.fats
              : typeof meal.fatContent === "number"
              ? meal.fatContent
              : 0;

          console.log(
            `Meal ${meal.mealType} - Calculated fat: ${calculatedFat}, Direct fat: ${meal.fat}, Using: ${fatValue}`
          );

          return {
            ...meal,
            // Ensure all nutritional values are numbers
            calories: typeof meal.calories === "number" ? meal.calories : 0,
            protein: typeof meal.protein === "number" ? meal.protein : 0,
            carbs: typeof meal.carbs === "number" ? meal.carbs : 0,
            fat: fatValue,
          };
        });

        setMeals(processedMeals);

        // Debug the processed meals that will be displayed
        console.log("Processed meals:", JSON.stringify(processedMeals.slice(0, 2)));
      } else {
        console.log("API did not return an array:", response.data);
        setMeals([]);
      }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          Alert.alert("Unauthorized", "You are not authorized to access this data. Please log in again.");
          setError("Authentication error");
        } else if (error.response?.status === 404) {
          Alert.alert(
            "API Error",
            "The meal log endpoint was not found. Please contact the app administrator."
          );
          setError("API endpoint not found");
        } else if (error.response?.status === 500) {
          Alert.alert("Server Error", "The meal log server is experiencing issues. Please try again later.");
          setError("Server error. Please contact the app administrator.");
        } else {
          Alert.alert("Error", `Failed to fetch meals: ${error.message}`);
          setError("Network error");
        }
      } else {
        Alert.alert("Error", "Failed to fetch meals. Please check your connection.");
        setError("Unknown error");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const userDocRef = doc(firestore, "users", user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();

        if (userData.activityLevel) {
          setActivityLevel(userData.activityLevel);
        }

        if (userData.bmr) {
          setBmr(userData.bmr);
        } else if (userData.height && userData.weight && userData.gender) {
          const age = userData.age || 30;
          const height = userData.height;
          const weight = userData.weight;
          const gender = userData.gender;

          let calculatedBmr = 0;
          if (gender === "male") {
            calculatedBmr = 88.362 + 13.397 * weight + 4.799 * height - 5.677 * age;
          } else if (gender === "female") {
            calculatedBmr = 447.593 + 9.247 * weight + 3.098 * height - 4.33 * age;
          }

          setBmr(calculatedBmr);
        }
      }
    } catch (error) {
      console.error("Error fetching user profile:", error);
    }
  };

  useEffect(() => {
    if (bmr && activityLevel) {
      const totalDailyCalories = Math.round(bmr * activityLevel);
      const remaining = totalDailyCalories - totals.calories;
      setRemainingCalories(remaining);
    }
  }, [bmr, activityLevel, totals.calories]);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  useEffect(() => {
    const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
    const totalProtein = meals.reduce((sum, meal) => sum + meal.protein, 0);
    const totalCarbs = meals.reduce((sum, meal) => sum + meal.carbs, 0);
    const totalFat = meals.reduce((sum, meal) => sum + (typeof meal.fat === 'number' ? meal.fat : 0), 0);

    console.log("Calculated totals:", { totalCalories, totalProtein, totalCarbs, totalFat });
    setTotals({ calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat });
  }, [meals]);

  useEffect(() => {
    fetchMeals();
  }, [selectedDate]);

  const onDateChange = (event: any, selected: Date | undefined) => {
    setShowDatePicker(false);
    if (selected) {
      setSelectedDate(selected);
    }
  };

  const deleteMeal = async (mealId: string) => {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error("User not logged in");
      }

      const token = await user.getIdToken();

      await axios.delete(
        `https://lify-app-production.up.railway.app/api/diet/mealLog/${mealId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setMeals((prevMeals) => prevMeals.filter((meal) => meal.id !== mealId));

      Alert.alert("Success", "Meal deleted successfully.");
    } catch (error) {
      Alert.alert("Error", "Failed to delete meal.");
    }
  };

  const goToPreviousDay = () => {
    const prevDay = new Date(selectedDate);
    prevDay.setDate(prevDay.getDate() - 1);
    setSelectedDate(prevDay);
  };

  const goToNextDay = () => {
    const nextDay = new Date(selectedDate);
    nextDay.setDate(nextDay.getDate() + 1);
    setSelectedDate(nextDay);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
          <Text style={styles.headerTitle}>Meal Log</Text>
          <TouchableOpacity
            style={styles.calendarButton}
            onPress={() => setShowDatePicker(true)}
          >
            <FontAwesome name="calendar" size={24} color={COLORS.text.onPrimary} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <View style={styles.dateNavigationContainer}>
        <TouchableOpacity 
          style={styles.dateNavigationButton} 
          onPress={goToPreviousDay}
        >
          <MaterialCommunityIcons name="chevron-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.dateDisplay}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={styles.dateText}>{formattedDate}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.dateNavigationButton} 
          onPress={goToNextDay}
        >
          <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      <View style={styles.totalsContainer}>
        <View style={styles.totalItem}>
          <MaterialCommunityIcons name="fire" size={24} color={COLORS.primary} />
          <Text style={styles.totalValue}>{Number(totals.calories).toFixed(1)}</Text>
          <Text style={styles.totalLabel}>Calories</Text>
        </View>
        <View style={styles.totalItem}>
          <MaterialCommunityIcons name="food-steak" size={24} color={COLORS.primary} />
          <Text style={styles.totalValue}>{Number(totals.protein).toFixed(1)}g</Text>
          <Text style={styles.totalLabel}>Protein</Text>
        </View>
        <View style={styles.totalItem}>
          <MaterialCommunityIcons name="bread-slice" size={24} color={COLORS.primary} />
          <Text style={styles.totalValue}>{Number(totals.carbs).toFixed(1)}g</Text>
          <Text style={styles.totalLabel}>Carbs</Text>
        </View>
        <View style={styles.totalItem}>
          <MaterialCommunityIcons name="oil" size={24} color={COLORS.primary} />
          <Text style={styles.totalValue}>{Number(totals.fat).toFixed(1)}g</Text>
          <Text style={styles.totalLabel}>Fat</Text>
        </View>
      </View>

      {remainingCalories !== null && (
        <View style={styles.remainingCaloriesContainer}>
          <MaterialCommunityIcons
            name="calculator"
            size={20}
            color={remainingCalories > 0 ? COLORS.success : COLORS.error}
          />
          <Text
            style={[
              styles.remainingCaloriesText,
              { color: remainingCalories > 0 ? COLORS.success : COLORS.error },
            ]}
          >
            {remainingCalories > 0
              ? `Calories Remaining: ${remainingCalories}`
              : `Calorie Limit Exceeded by: ${Math.abs(remainingCalories)}`}
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading meal data...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={COLORS.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchMeals}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : meals.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="food-off" size={64} color={COLORS.text.secondary} />
          <Text style={styles.emptyText}>No meals recorded for this date</Text>
          
          {/* Large centered Add Meal button for empty days */}
          <TouchableOpacity
            style={styles.emptyStateAddButton}
            onPress={() => navigation.navigate("DietMeals")}
          >
            <LinearGradient
              colors={[COLORS.primary, COLORS.primaryDark]}
              style={styles.emptyStateButtonGradient}
            >
              <MaterialCommunityIcons name="plus" size={24} color={COLORS.text.onPrimary} />
              <Text style={styles.emptyStateAddButtonText}>Add Meal</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={meals}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <View style={styles.mealCard}>
              <View style={styles.mealHeader}>
                <View style={styles.mealNameTimeContainer}>
                  <Text style={styles.mealType}>{item.mealType}</Text>
                  <View style={styles.mealTimeContainer}>
                    <MaterialCommunityIcons name="clock-outline" size={16} color={COLORS.text.secondary} />
                    <Text style={styles.mealTimeText}>
                      {new Date(item.eatenAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </View>
                </View>
                
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteMeal(item.id)}
                >
                  <MaterialCommunityIcons name="delete-outline" size={24} color={COLORS.error} />
                </TouchableOpacity>
              </View>

              <View style={styles.mealDetails}>
                <View style={styles.mealDetailItem}>
                  <MaterialCommunityIcons name="fire" size={18} color={COLORS.primary} />
                  <Text style={styles.mealDetailText}>{Number(item.calories).toFixed(1)} kcal</Text>
                </View>
                <View style={styles.mealDetailItem}>
                  <MaterialCommunityIcons name="food-steak" size={18} color={COLORS.primary} />
                  <Text style={styles.mealDetailText}>{Number(item.protein).toFixed(1)}g protein</Text>
                </View>
                <View style={styles.mealDetailItem}>
                  <MaterialCommunityIcons name="bread-slice" size={18} color={COLORS.primary} />
                  <Text style={styles.mealDetailText}>{Number(item.carbs).toFixed(1)}g carbs</Text>
                </View>
                <View style={styles.mealDetailItem}>
                  <MaterialCommunityIcons name="oil" size={18} color={COLORS.primary} />
                  <Text style={styles.mealDetailText}>
                    {Number(typeof item.fat === 'number' ? item.fat : 0).toFixed(1)}g fat
                  </Text>
                </View>
              </View>
            </View>
          )}
        />
      )}

      {/* Floating Add Meal Button - only visible when meals exist */}
      {!loading && !error && meals.length > 0 && (
        <TouchableOpacity
          style={styles.floatingAddButton}
          onPress={() => navigation.navigate("DietMeals")}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryDark]}
            style={styles.floatingButtonGradient}
          >
            <MaterialCommunityIcons name="plus" size={30} color={COLORS.text.onPrimary} />
          </LinearGradient>
        </TouchableOpacity>
      )}
    </SafeAreaView>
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  dateNavigationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.l,
    marginBottom: SPACING.m,
  },
  dateNavigationButton: {
    padding: SPACING.s,
  },
  dateDisplay: {
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
  },
  dateText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
  },
  totalsContainer: {
    ...COMPONENTS.card,
    flexDirection: "row",
    justifyContent: "space-around",
    marginHorizontal: SPACING.m,
    marginBottom: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 16,
    padding: SPACING.m,
  },
  totalItem: {
    alignItems: "center",
  },
  totalValue: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
    marginTop: SPACING.xs,
  },
  totalLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
  },
  remainingCaloriesContainer: {
    ...COMPONENTS.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    marginHorizontal: SPACING.m,
    marginBottom: SPACING.m,
    paddingVertical: SPACING.s,
    paddingHorizontal: SPACING.m,
  },
  remainingCaloriesText: {
    ...TYPOGRAPHY.body1,
    fontWeight: "bold",
    marginLeft: SPACING.s,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.l,
  },
  loadingText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.secondary,
    marginTop: SPACING.m,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.l,
  },
  errorText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.error,
    marginVertical: SPACING.m,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 8,
  },
  retryButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.l,
  },
  emptyText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.secondary,
    marginVertical: SPACING.m,
    textAlign: "center",
  },
  
  // Styled button for empty days
  emptyStateAddButton: {
    width: "70%",
    height: 56,
    borderRadius: 12,
    overflow: "hidden",
    marginTop: SPACING.xl,
  },
  emptyStateButtonGradient: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    height: "100%",
    paddingHorizontal: SPACING.l,
  },
  emptyStateAddButtonText: {
    ...TYPOGRAPHY.button,
    fontSize: 18,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.s,
  },
  
  // Float button for days with meals
  floatingAddButton: {
    position: "absolute",
    bottom: SPACING.xl,
    right: SPACING.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  floatingButtonGradient: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  
  listContainer: {
    padding: SPACING.m,
  },
  mealCard: {
    ...COMPONENTS.card,
    marginBottom: SPACING.m,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.m,
  },
  mealHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.s,
    marginBottom: SPACING.s,
  },
  mealNameTimeContainer: {
    flex: 1,
  },
  mealType: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  mealTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 2,
    marginTop: 2,
  },
  mealTimeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    marginLeft: 4,
  },
  deleteButton: {
    padding: SPACING.xs,
    marginLeft: SPACING.s,
  },
  mealDetails: {
    marginTop: SPACING.xs,
  },
  mealDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  mealDetailText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.primary,
    marginLeft: SPACING.s,
  },
});

export default MealDisplay;