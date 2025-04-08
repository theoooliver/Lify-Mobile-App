/* import React, { useState, useEffect } from "react";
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

  const formattedDate = `${selectedDate.getFullYear()}-${(selectedDate.getMonth() + 1)
    .toString()
    .padStart(2, "0")}-${selectedDate.getDate().toString().padStart(2, "0")}`;

  const fetchMeals = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error("User not logged in");
      }

      const token = await user.getIdToken(); 

      const response = await axios.get(
        `https://lify-app-production.up.railway.app/api/diet/mealLog?date=${formattedDate}`,
        {
          headers: {
            Authorization: `Bearer ${token}`, 
          },
        }
      );

      const filteredMeals = response.data.filter((meal: { eatenAt: string }) => {
        const mealDate = new Date(meal.eatenAt).toISOString().split("T")[0];
        return mealDate === formattedDate;
      });

      setMeals(filteredMeals);
    } catch (error) {
      console.error("Error fetching meals:", error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        Alert.alert("Unauthorized", "You are not authorized to access this data. Please log in.");
      } else {
        Alert.alert("Error", "Failed to fetch meals.");
      }
    }
  };

  useEffect(() => {
    fetchMeals();
  }, [selectedDate]);

  const onDateChange = (event: any, selected: Date | undefined) => {
    setShowDatePicker(false); // Hide the date picker
    if (selected) {
      setSelectedDate(selected); // Update the selected date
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

export default MealDisplay; */

// Ok, asked copilot to rewrite the code above with the added feature of totals display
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
  const [totals, setTotals] = useState({ calories: 0, protein: 0, carbs: 0 }); // State for totals

  const formattedDate = `${selectedDate.getFullYear()}-${(selectedDate.getMonth() + 1)
    .toString()
    .padStart(2, "0")}-${selectedDate.getDate().toString().padStart(2, "0")}`;

  const fetchMeals = async () => {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error("User not logged in");
      }

      const token = await user.getIdToken();

      const response = await axios.get(
        `https://lify-app-production.up.railway.app/api/diet/mealLog?date=${formattedDate}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const filteredMeals = response.data.filter((meal: { eatenAt: string }) => {
        const mealDate = new Date(meal.eatenAt).toISOString().split("T")[0];
        return mealDate === formattedDate;
      });

      setMeals(filteredMeals);
    } catch (error) {
      console.error("Error fetching meals:", error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        Alert.alert("Unauthorized", "You are not authorized to access this data. Please log in.");
      } else {
        Alert.alert("Error", "Failed to fetch meals.");
      }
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

  // Calculate totals whenever the meals array changes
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

      {/* Totals Display */}
      <View style={styles.totalsContainer}>
        <Text style={styles.totalsText}>Total Calories: {totals.calories} kcal</Text>
        <Text style={styles.totalsText}>Total Protein: {totals.protein} g</Text>
        <Text style={styles.totalsText}>Total Carbs: {totals.carbs} g</Text>
      </View>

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