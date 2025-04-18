import React, { useState, useEffect, useCallback } from "react";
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
  FlatList,
  Modal,
} from "react-native";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import axios from "axios";
import { auth } from "../../firebaseConfig";
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from "../../styles/StyleSystem";

const DietMeals = ({ navigation }: { navigation: any }) => {
  // Basic meal info
  const [mealName, setMealName] = useState("");
  const [loading, setLoading] = useState(false);

  // Food search state
  const [foodQuery, setFoodQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selectedFoods, setSelectedFoods] = useState<any[]>([]);
  const [editingFoodIndex, setEditingFoodIndex] = useState<number | null>(null);
  const [foodAmount, setFoodAmount] = useState(""); // Changed from "100" to empty string
  const [selectedUnit, setSelectedUnit] = useState("g");
  const [showAmountModal, setShowAmountModal] = useState(false);
  const [selectedFood, setSelectedFood] = useState<any | null>(null);

  // Debounce search
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);

  // Calculate nutrition totals
  const [totals, setTotals] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });

  // List of available units - updated with API-compatible values
  const units = [
    { label: "Grams", value: "g", apiValue: "g" },
    { label: "Milliliters", value: "ml", apiValue: "ml" },
    { label: "Units", value: "unit", apiValue: "serving" },
  ];

  // Update totals when selected foods change
  useEffect(() => {
    const newTotals = selectedFoods.reduce((acc, food) => {
      return {
        calories: acc.calories + (food.calories || 0),
        protein: acc.protein + (food.protein || 0),
        carbs: acc.carbs + (food.carbs || 0),
        fat: acc.fat + (food.fat || 0)
      };
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

    setTotals(newTotals);
  }, [selectedFoods]);

  // Debounce the search query
  const handleQueryChange = (text: string) => {
    setFoodQuery(text);
    if (typingTimeout) clearTimeout(typingTimeout);
    
    const timeout = setTimeout(() => {
      setDebouncedQuery(text);
    }, 500);
    
    setTypingTimeout(timeout);
  };

  // Trigger search when debounced query changes
  useEffect(() => {
    if (debouncedQuery.trim().length > 2) {
      searchFood();
    } else {
      setShowResults(false);
    }
  }, [debouncedQuery]);

  // Search for food
  const searchFood = async () => {
    if (!foodQuery.trim() || foodQuery.trim().length < 2) return;

    setSearchLoading(true);
    setSearchResults([]);

    try {
      const directResponse = await axios.get(
        "https://api.spoonacular.com/food/ingredients/search",
        {
          params: {
            query: foodQuery,
            apiKey: "REDACTED",
            number: 8,
            metaInformation: true,
          },
        }
      );

      if (directResponse.data.results && directResponse.data.results.length > 0) {
        setSearchResults(directResponse.data.results);
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(true);
      }
    } catch (error) {
      console.error("Error searching for food:", error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  // Get food nutrition details
  const getFoodNutrition = async (foodId: number, amount: number, unit: string, isEditing: boolean = false) => {
    try {
      setLoading(true);

      // Map the selected unit to the API-compatible unit
      let apiUnit;
      switch (unit) {
        case "unit":
          apiUnit = "serving"; // The API uses "serving" for whole food units
          break;
        case "ml":
          apiUnit = "ml";
          break;
        case "g":
        default:
          apiUnit = "g";
      }
      
      console.log(`Getting nutrition for ${amount} ${apiUnit} of food ID ${foodId}`);

      const directResponse = await axios.get(
        `https://api.spoonacular.com/food/ingredients/${foodId}/information`,
        {
          params: {
            apiKey: "REDACTED",
            amount,
            unit: apiUnit,
          },
        }
      );

      // Extract nutrients from direct API response
      const nutrients = directResponse.data.nutrition.nutrients.reduce(
        (acc: any, nutrient: any) => {
          acc[nutrient.name.toLowerCase()] = nutrient.amount;
          return acc;
        },
        {}
      );

      // Debug nutrition values received from API
      console.log("Nutrition received:", {
        calories: nutrients.calories || 0,
        protein: nutrients.protein || 0,
        carbs: nutrients.carbohydrates || nutrients.carbs || 0,
        fat: nutrients.fat || 0
      });

      // Create food object
      const foodItem = {
        id: foodId,
        name: directResponse.data.name,
        amount,
        unit,
        calories: nutrients.calories || 0,
        protein: nutrients.protein || 0,
        carbs: nutrients.carbohydrates || nutrients.carbs || 0,
        fat: nutrients.fat || 0,
        originalUnit: unit,
        apiUnit: apiUnit // Store the API unit used for reference
      };

      // Add or update food in the list
      if (isEditing && editingFoodIndex !== null) {
        // Update existing food
        setSelectedFoods(prevFoods => {
          const updatedFoods = [...prevFoods];
          updatedFoods[editingFoodIndex] = foodItem;
          return updatedFoods;
        });
      } else {
        // Add new food
        setSelectedFoods(prevFoods => [...prevFoods, foodItem]);
      }
      
      setEditingFoodIndex(null);

      // Reset search state to allow adding more foods
      setShowResults(false);
      setFoodQuery("");
      setFoodAmount(""); // Reset amount field to empty
    } catch (error) {
      console.error("Error getting food nutrition:", error);
      Alert.alert("Error", "Failed to get nutrition information.");
    } finally {
      setLoading(false);
    }
  };

  // Handle food selection
  const selectFood = (food: any) => {
    // Don't add a temporary food, just store the ID and show the modal
    setShowAmountModal(true);
    
    // Store minimal information about the selected food
    const tempFoodInfo = { 
      id: food.id,
      name: food.name,
      isEditing: editingFoodIndex !== null
    };
    
    // Store temporarily but don't add to selectedFoods yet
    const storedFoodIndex = editingFoodIndex !== null ? editingFoodIndex : null;
    
    // Save reference to the food being processed
    setSelectedFood(tempFoodInfo);
    setShowResults(false);
  };

  // Handle editing a food item
  const editFood = (index: number) => {
    setEditingFoodIndex(index);
    const food = selectedFoods[index];
    setFoodAmount(food.amount.toString());
    setSelectedUnit(food.unit || "g");
    setShowAmountModal(true);
  };

  // Remove a food from the list
  const removeFood = (index: number) => {
    setSelectedFoods(prevFoods => prevFoods.filter((_, i) => i !== index));
  };

  // Handle amount confirmation
  const confirmAmount = () => {
    // Use 100 as default only if nothing is entered for grams and ml, but use 1 for units
    let amount;
    if (foodAmount) {
      amount = parseInt(foodAmount);
    } else {
      // Default to 1 for "unit" measurements and 100 for other units
      amount = selectedUnit === "unit" ? 1 : 100;
    }
    
    if (selectedFood) {
      if (editingFoodIndex !== null) {
        // We're editing an existing food
        getFoodNutrition(
          selectedFood.id, 
          amount, 
          selectedUnit, 
          true
        );
      } else {
        // Adding a new food
        getFoodNutrition(
          selectedFood.id, 
          amount, 
          selectedUnit, 
          false
        );
      }
    }
    
    // Reset state
    setShowAmountModal(false);
    setSelectedFood(null);
    setFoodAmount(""); // Reset to empty for next time
  };

  // Format amount display
  const formatAmount = (amount: number, unit: string) => {
    switch (unit) {
      case "unit":
        return amount === 1 ? `${amount} unit` : `${amount} units`;
      case "ml":
        return `${amount}ml`;
      case "g":
      default:
        return `${amount}g`;
    }
  };

  // Add the meal
  const addMeal = async () => {
    if (!mealName.trim()) {
      Alert.alert("Error", "Please enter a meal name.");
      return;
    }

    if (selectedFoods.length === 0) {
      Alert.alert("Error", "Please add at least one food item.");
      return;
    }

    setLoading(true);

    try {
      // Ensure all nutrients are properly calculated
      const mealTotals = selectedFoods.reduce((acc, food) => {
        return {
          calories: acc.calories + (food.calories || 0),
          protein: acc.protein + (food.protein || 0),
          carbs: acc.carbs + (food.carbs || 0),
          fat: acc.fat + (food.fat || 0)
        };
      }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
      
      // Debug what we're sending to the API
      console.log("Sending meal to API:", {
        mealName: mealName.trim(),
        calories: mealTotals.calories,
        protein: mealTotals.protein,
        carbs: mealTotals.carbs,
        fat: mealTotals.fat,
        foodCount: selectedFoods.length
      });

      const token = await getAuthToken();
      
      // Create a structured payload that ensures fat is properly named
      const mealPayload = {
        mealType: mealName.trim(),
        calories: mealTotals.calories,
        protein: mealTotals.protein,
        carbs: mealTotals.carbs,
        fat: mealTotals.fat, // Explicitly include fat with the correct property name
        servings: 1,
        mealId: `meal-${Date.now()}`,
        eatenAt: new Date().toISOString(),
        foods: selectedFoods.map(food => ({
          name: food.name,
          amount: food.amount,
          unit: food.unit,
          nutrients: {
            calories: food.calories || 0,
            protein: food.protein || 0,
            carbs: food.carbs || 0,
            fat: food.fat || 0 // Ensure each food has a fat value
          }
        }))
      };

      await axios.post(
        `https://lify-app-production.up.railway.app/api/diet/mealLog`,
        mealPayload,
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
              // Clear input fields
              setMealName("");
              setSelectedFoods([]);
              setFoodQuery("");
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
      <SafeAreaView style={styles.safeArea}>
        {/* Header - Keep this fixed */}
        <LinearGradient
          colors={[COLORS.primaryDark, COLORS.primary]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <FontAwesome
                name="arrow-left"
                size={24}
                color={COLORS.text.onPrimary}
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create Meal</Text>
            <TouchableOpacity
              style={styles.calendarButton}
              onPress={() => navigation.navigate("MealDisplay")}
            >
              <FontAwesome
                name="calendar"
                size={24}
                color={COLORS.text.onPrimary}
              />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Main scrollable content - Modified to improve touch response */}
        <ScrollView 
          style={styles.mainScrollView}
          contentContainerStyle={styles.mainScrollContent}
          showsVerticalScrollIndicator={true}
          alwaysBounceVertical={true}
          scrollEnabled={true}
          nestedScrollEnabled={true}
          overScrollMode="always"
          bounces={true}
          keyboardShouldPersistTaps="never" // Changed from "handled" to improve scrolling
          scrollEventThrottle={16} // Add for smoother scrolling
        >
          {/* Top Container */}
          <View style={styles.topContainer}>
            {/* Meal Name Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Meal Name</Text>
              <TextInput
                style={styles.input}
                value={mealName}
                onChangeText={setMealName}
                placeholder="What are you eating? (e.g., Breakfast, Lunch)"
                placeholderTextColor={COLORS.text.secondary}
                textAlignVertical="center"
                multiline={false}
              />
            </View>

            {/* Search Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Add Foods</Text>
              <View style={styles.searchInputWrapper}>
                <TextInput
                  style={styles.searchInput}
                  value={foodQuery}
                  onChangeText={handleQueryChange}
                  placeholder="Search foods (e.g., apple, rice)"
                  placeholderTextColor={COLORS.text.secondary}
                  clearButtonMode="never"
                  autoCapitalize="none"
                  autoCorrect={false}
                  textAlignVertical="center"
                />
                {searchLoading ? (
                  <View style={styles.searchActivityIndicator}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  </View>
                ) : (
                  <TouchableOpacity 
                    style={styles.clearButton}
                    onPress={() => setFoodQuery("")}
                  >
                    {foodQuery.length > 0 && (
                      <FontAwesome name="times-circle" size={16} color={COLORS.text.secondary} />
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          {/* Rest of the content */}
          <View style={styles.mainContentContainer}>
            {showResults ? (
              <View style={styles.resultsContainer}>
                <Text style={styles.sectionTitle}>Search Results</Text>
                {searchResults.length > 0 ? (
                  searchResults.map((item) => (
                    <TouchableOpacity
                      key={item.id.toString()}
                      style={styles.resultItem}
                      onPress={() => selectFood(item)}
                    >
                      <MaterialCommunityIcons
                        name="food-apple"
                        size={22}
                        color={COLORS.primary}
                        style={styles.resultIcon}
                      />
                      <Text style={styles.resultName}>{item.name}</Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <View style={styles.emptyResultContainer}>
                    {foodQuery.length < 2 ? (
                      <Text style={styles.noResultsText}>
                        Type at least 3 characters to search
                      </Text>
                    ) : (
                      <Text style={styles.noResultsText}>
                        No results found for "{foodQuery}"
                      </Text>
                    )}
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.formCard}>
                {/* Selected Foods Section */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Selected Foods</Text>
                  
                  {selectedFoods.length === 0 ? (
                    <View style={styles.emptyFoodsContainer}>
                      <MaterialCommunityIcons 
                        name="food-variant" 
                        size={40} 
                        color={COLORS.text.secondary} 
                      />
                      <Text style={styles.emptyFoodsText}>
                        Search and add foods to your meal
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.selectedFoodsList}>
                      {selectedFoods.map((food, index) => (
                        <View key={`${food.id}-${index}`} style={styles.foodItem}>
                          <View style={styles.foodItemHeader}>
                            <Text style={styles.foodItemName}>{food.name}</Text>
                            <View style={styles.foodItemActions}>
                              <TouchableOpacity
                                style={styles.foodItemAction}
                                onPress={() => editFood(index)}
                              >
                                <FontAwesome name="pencil" size={18} color={COLORS.primary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.foodItemAction}
                                onPress={() => removeFood(index)}
                              >
                                <FontAwesome name="trash" size={18} color={COLORS.error} />
                              </TouchableOpacity>
                            </View>
                          </View>
                          
                          <Text style={styles.foodItemAmount}>
                            {formatAmount(food.amount, food.unit || "g")}
                          </Text>
                          
                          <View style={styles.foodItemNutrients}>
                            <View style={styles.nutrientBadge}>
                              <MaterialCommunityIcons name="fire" size={14} color={COLORS.text.primary} />
                              <Text style={styles.nutrientValue}>{Math.round(food.calories)} kcal</Text>
                            </View>
                            <View style={styles.nutrientBadge}>
                              <MaterialCommunityIcons name="food-steak" size={14} color={COLORS.text.primary} />
                              <Text style={styles.nutrientValue}>{Math.round(food.protein)}g</Text>
                            </View>
                            <View style={styles.nutrientBadge}>
                              <MaterialCommunityIcons name="bread-slice" size={14} color={COLORS.text.primary} />
                              <Text style={styles.nutrientValue}>{Math.round(food.carbs)}g</Text>
                            </View>
                            <View style={styles.nutrientBadge}>
                              <MaterialCommunityIcons name="oil" size={14} color={COLORS.text.primary} />
                              <Text style={styles.nutrientValue}>{Math.round(food.fat)}g</Text>
                            </View>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                {/* Nutrition Totals Section */}
                {selectedFoods.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.totalsHeader}>
                      <Text style={styles.sectionTitle}>Nutrition Totals</Text>
                    </View>
                    
                    <View style={styles.totalsCard}>
                      <View style={styles.totalItem}>
                        <MaterialCommunityIcons name="fire" size={24} color={COLORS.primary} />
                        <Text style={styles.totalValue}>{Math.round(totals.calories)}</Text>
                        <Text style={styles.totalLabel}>Calories</Text>
                      </View>
                      <View style={styles.totalItem}>
                        <MaterialCommunityIcons name="food-steak" size={24} color={COLORS.primary} />
                        <Text style={styles.totalValue}>{Math.round(totals.protein)}g</Text>
                        <Text style={styles.totalLabel}>Protein</Text>
                      </View>
                      <View style={styles.totalItem}>
                        <MaterialCommunityIcons name="bread-slice" size={24} color={COLORS.primary} />
                        <Text style={styles.totalValue}>{Math.round(totals.carbs)}g</Text>
                        <Text style={styles.totalLabel}>Carbs</Text>
                      </View>
                      <View style={styles.totalItem}>
                        <MaterialCommunityIcons name="oil" size={24} color={COLORS.primary} />
                        <Text style={styles.totalValue}>{Math.round(totals.fat)}g</Text>
                        <Text style={styles.totalLabel}>Fat</Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Submit Button */}
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={addMeal}
                  disabled={loading || selectedFoods.length === 0}
                >
                  <LinearGradient
                    colors={[COLORS.primary, COLORS.primaryDark]}
                    style={styles.buttonGradient}
                  >
                    {loading ? (
                      <ActivityIndicator color={COLORS.text.onPrimary} />
                    ) : (
                      <>
                        <MaterialCommunityIcons
                          name="plus"
                          size={24}
                          color={COLORS.text.onPrimary}
                        />
                        <Text style={styles.addButtonText}>Add Meal</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Modal */}
        <Modal
          visible={showAmountModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => {
            setShowAmountModal(false);
            setFoodAmount(""); // Reset amount when closing modal
          }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Enter Amount</Text>

              <View style={styles.amountInputContainer}>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  value={foodAmount}
                  onChangeText={setFoodAmount}
                  placeholder="Enter amount:"
                  placeholderTextColor={COLORS.text.secondary}
                />

                <View style={styles.unitSelectorContainer}>
                  {units.map((unit) => (
                    <TouchableOpacity
                      key={unit.value}
                      style={[
                        styles.unitButton,
                        selectedUnit === unit.value && styles.unitButtonSelected,
                      ]}
                      onPress={() => setSelectedUnit(unit.value)}
                    >
                      <Text
                        style={[
                          styles.unitButtonText,
                          selectedUnit === unit.value && styles.unitButtonTextSelected,
                        ]}
                      >
                        {unit.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setShowAmountModal(false);
                    setSelectedFood(null);
                    setFoodAmount(""); // Reset amount when canceling
                    setEditingFoodIndex(null);
                  }}
                >
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.confirmButton]}
                  onPress={confirmAmount}
                >
                  <Text style={styles.modalButtonText}>Confirm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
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
  scrollView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.l,
    paddingBottom: SPACING.xxl * 3,
    flexGrow: 1,
  },
  formCard: {
    ...COMPONENTS.card,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 16,
    padding: SPACING.l,
    minHeight: 100,
  },
  section: {
    marginBottom: SPACING.l,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
    marginBottom: SPACING.m,
  },
  input: {
    ...TYPOGRAPHY.body1,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: SPACING.m,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text.primary,
    height: 60,
    lineHeight: 24,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  searchInputWrapper: {
    position: "relative",
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    height: 56,
  },
  searchInput: {
    ...TYPOGRAPHY.body1,
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: SPACING.m,
    paddingRight: 40,
    fontSize: 16,
    color: COLORS.text.primary,
    height: 56,
    lineHeight: 22,
    textAlignVertical: 'center',
  },
  searchActivityIndicator: {
    position: "absolute",
    right: 10,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearButton: {
    position: "absolute",
    right: 10,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultsContainer: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },
  resultsList: {
    flex: 1,
    padding: SPACING.s,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.m,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  resultIcon: {
    marginRight: SPACING.s,
  },
  resultName: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
    textTransform: "capitalize",
  },
  noResultsText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    textAlign: "center",
    padding: SPACING.m,
  },
  emptyResultContainer: {
    padding: SPACING.m,
    alignItems: "center",
  },
  emptyFoodsContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.xl,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: "dashed",
  },
  emptyFoodsText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    marginTop: SPACING.m,
    textAlign: "center",
  },
  selectedFoodsList: {
    marginTop: SPACING.s,
  },
  foodItem: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: SPACING.m,
    marginBottom: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  foodItemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.xs,
  },
  foodItemName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
    flex: 1,
    textTransform: "capitalize",
  },
  foodItemActions: {
    flexDirection: "row",
  },
  foodItemAction: {
    padding: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  foodItemAmount: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    marginBottom: SPACING.s,
  },
  foodItemNutrients: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  nutrientBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surfaceLight,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 16,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  nutrientValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.primary,
    marginLeft: 4,
  },
  totalsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalsCard: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  totalItem: {
    alignItems: "center",
  },
  totalValue: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
    marginVertical: SPACING.xs,
  },
  totalLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
  },
  addButton: {
    marginTop: SPACING.m,
    marginBottom: SPACING.m, // Add bottom margin to button
    borderRadius: 12,
    overflow: "hidden",
  },
  buttonGradient: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.m,
  },
  addButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.s,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    ...COMPONENTS.card,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 16,
    padding: SPACING.l,
    width: "85%",
  },
  modalTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
    textAlign: "center",
    marginBottom: SPACING.l,
  },
  amountInputContainer: {
    marginBottom: SPACING.m,
  },
  modalInput: {
    ...TYPOGRAPHY.body1,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: SPACING.m,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.s,
    textAlign: "center",
    fontSize: 18,
    height: 60,
    lineHeight: 24,
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  unitSelectorContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginVertical: SPACING.s,
  },
  unitButton: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.m,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginHorizontal: SPACING.xs,
    marginBottom: SPACING.s,
    backgroundColor: COLORS.surfaceLight,
  },
  unitButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  unitButtonText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.primary,
  },
  unitButtonTextSelected: {
    color: COLORS.text.onPrimary,
    fontWeight: "bold",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalButton: {
    flex: 1,
    padding: SPACING.m,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: COLORS.error,
    marginRight: SPACING.s,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    marginLeft: SPACING.s,
  },
  modalButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  topContainer: {
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.l,
    paddingTop: SPACING.m,
    marginBottom: SPACING.m,
  },
  mainScrollView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  mainScrollContent: {
    paddingBottom: SPACING.l,
    flexGrow: 1,
    paddingHorizontal: 0, // Remove horizontal padding from content container
  },
  mainContentContainer: {
    paddingHorizontal: SPACING.l,
    paddingBottom: SPACING.m,
  },
});

export default DietMeals;

// Helper function to get auth token
async function getAuthToken() {
  const user = auth.currentUser;
  if (!user) {
    throw new Error("User is not authenticated.");
  }
  const token = await user.getIdToken();
  return token;
}
