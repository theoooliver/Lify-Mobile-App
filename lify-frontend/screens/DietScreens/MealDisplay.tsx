import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from "react-native";
import Icon from "react-native-vector-icons/AntDesign";
import axios from "axios";
import DateTimePicker from "@react-native-community/datetimepicker";
import { auth } from "../../firebaseConfig";

const MealDisplay = ({ navigation }: { navigation: any }) => {
  const [meals, setMeals] = useState<
    { id: string; mealType: string; calories: number; protein: number; carbs: number; servings: number; eatenAt: string }[]
  >([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [totals, setTotals] = useState({ calories: 0, protein: 0, carbs: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

      console.log(`Fetching meals for date: ${formattedDate} with user: ${user.uid}`);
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

      console.log(`Received ${response.data.length} meals from server`);

      if (Array.isArray(response.data)) {
        const filteredMeals = response.data.filter((meal: { eatenAt: string }) => {
          if (!meal.eatenAt) {
            console.log("Warning: meal without eatenAt date", meal);
            return false;
          }

          try {
            const mealDate = new Date(meal.eatenAt).toISOString().split("T")[0];
            const matches = mealDate === formattedDate;
            console.log(`Meal date: ${mealDate}, Selected date: ${formattedDate}, Match: ${matches}`);
            return matches;
          } catch (error) {
            console.log(`Error parsing date: ${meal.eatenAt}`, error);
            return false;
          }
        });

        console.log(`Filtered to ${filteredMeals.length} meals for ${formattedDate}`);
        setMeals(filteredMeals);
      } else {
        console.log("Response data is not an array:", response.data);
        setMeals([]);
      }
    } catch (error) {
      console.error("Error fetching meals:", error);

      if (axios.isAxiosError(error)) {
        console.log("Axios error details:");
        console.log(`- Status: ${error.response?.status}`);
        console.log(`- Status text: ${error.response?.statusText}`);
        console.log(`- Data:`, error.response?.data);

        if (error.response?.status === 401) {
          Alert.alert("Unauthorized", "You are not authorized to access this data. Please log in again.");
          setError("Authentication error");
        } else if (error.response?.status === 404) {
          Alert.alert(
            "API Error",
            "The meal log endpoint was not found. Please contact the app administrator."
          );
          setError("API endpoint not found");

          try {
            console.log("Attempting direct Firestore query...");
            setError("Please check app updates or contact support");
          } catch (e) {
            console.error("Fallback approach failed:", e);
          }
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

  useEffect(() => {
    const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
    const totalProtein = meals.reduce((sum, meal) => sum + meal.protein, 0);
    const totalCarbs = meals.reduce((sum, meal) => sum + meal.carbs, 0);

    setTotals({ calories: totalCalories, protein: totalProtein, carbs: totalCarbs });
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
      console.error("Error deleting meal:", error);
      Alert.alert("Error", "Failed to delete meal.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Icon name="arrowleft" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <View style={styles.dateDisplay}>
        <Text style={styles.dateText}>Selected Date: {formattedDate}</Text>
      </View>

      <TouchableOpacity
        style={styles.calendarButton}
        onPress={() => setShowDatePicker(true)}
      >
        <Icon name="calendar" size={50} color="#3D8E33" />
      </TouchableOpacity>

      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      <View style={styles.totalsContainer}>
        <Text style={styles.totalsText}>Total Calories: {totals.calories} kcal</Text>
        <Text style={styles.totalsText}>Total Protein: {totals.protein} g</Text>
        <Text style={styles.totalsText}>Total Carbs: {totals.carbs} g</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading meal data...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchMeals}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : meals.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No meals recorded for this date</Text>
        </View>
      ) : (
        <FlatList
          data={meals}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.mealItem}>
              <Text style={styles.mealText}>Meal: {item.mealType}</Text>
              <Text style={styles.mealText}>Calories: {item.calories} kcal</Text>
              <Text style={styles.mealText}>Protein: {item.protein} g</Text>
              <Text style={styles.mealText}>Carbs: {item.carbs} g</Text>
              <Text style={styles.mealText}>Servings: {item.servings}</Text>
              <Text style={styles.mealText}>Eaten At: {new Date(item.eatenAt).toLocaleTimeString()}</Text>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => deleteMeal(item.id)}
              >
                <Icon name="delete" size={24} color="#FF0000" />
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#FF0000',
    marginBottom: 20,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#3D8E33',
    padding: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 1,
    backgroundColor: "#3D8E33",
    padding: 10,
    justifyContent: "center",
    alignItems: "center",
    width: 40,
    height: 40,
  },
  calendarButton: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 1,
    padding: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  dateDisplay: {
    alignItems: "center",
    marginTop: 100,
    marginBottom: 20,
  },
  dateText: {
    fontSize: 18,
    color: "#333",
  },
  totalsContainer: {
    alignItems: "center",
    marginBottom: 20,
    padding: 10,
    backgroundColor: "#3D8E33",
    borderRadius: 10,
    marginHorizontal: 20,
  },
  totalsText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  mealItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    backgroundColor: "#f9f9f9",
    marginBottom: 5,
    borderRadius: 5,
  },
  mealText: {
    fontSize: 16,
    color: "#333",
  },
  deleteButton: {
    marginTop: 10,
    alignSelf: "flex-end",
    backgroundColor: "#FFCCCC",
    padding: 10,
    borderRadius: 5,
  },
});

export default MealDisplay;