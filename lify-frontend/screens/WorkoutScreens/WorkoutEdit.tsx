import React, { useState, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  FlatList
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AntDesign from 'react-native-vector-icons/AntDesign';
import Feather from 'react-native-vector-icons/Feather';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';
import { getWorkout, getExercises } from '../../apiService';
import RoutineHandler from '../../components/RoutineHandler';

interface ExerciseSet {
  reps: number;
  weight: number;
}

interface Exercise {
  id: string;
  name: string;
  sets: ExerciseSet[];
  position?: number; // Added position property as optional
}

interface Workout {
  id: string;
  name: string;
  exercises: Exercise[];
}

import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';

// Replace the type definition with a simpler version
type WorkoutEditProps = {
  route: any;
  navigation: any;
};

const WorkoutEdit = ({ route, navigation }: WorkoutEditProps) => {
  // Add error handling for route params
  const workoutId = route.params?.workoutId;
  
  if (!workoutId) {
    console.error('No workoutId provided to WorkoutEdit screen');
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Error: No workout ID provided</Text>
        <TouchableOpacity 
          style={styles.errorButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.errorButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [workoutName, setWorkoutName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [availableExercises, setAvailableExercises] = useState<Exercise[]>([]);
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredExercises, setFilteredExercises] = useState<Exercise[]>([]);

  // Create a ref for the RoutineHandler
  const routineHandlerRef = useRef(
    new RoutineHandler({
      navigation,
      setWorkouts: () => {}, // We'll update this with real implementation as needed
      setExercisePreviews: () => {} // We'll update this with real implementation as needed
    })
  );

  useEffect(() => {
    fetchWorkoutDetails();
    fetchAvailableExercises();
  }, []);

  const fetchWorkoutDetails = async () => {
    try {
      setLoading(true);
      console.log('Fetching workout details for ID:', workoutId);
      const data = await getWorkout(workoutId);
      console.log('Received workout data:', data);
      
      setWorkout(data);
      setWorkoutName(data.name || '');
      
      // Safely handle the exercises array with better error handling
      if (!data.exercises || !Array.isArray(data.exercises)) {
        console.error('Invalid exercises data:', data.exercises);
        setExercises([]);
        return;
      }
      
      // Format exercises to include sets with reps and weight
      const formattedExercises = data.exercises.map((exercise: any) => {
        // If exercise already has an array of sets, use it
        if (Array.isArray(exercise.sets)) {
          return {
            id: exercise.id || '',
            name: exercise.name || '',
            sets: exercise.sets,
          };
        }
        
        // Otherwise create an array of sets based on the set count
        const setCount = exercise.sets || 3;
        const defaultReps = exercise.reps || 10;
        const defaultWeight = exercise.weight || 0;
        
        return {
          id: exercise.id || '',
          name: exercise.name || '',
          sets: Array(setCount).fill(0).map(() => ({
            reps: defaultReps,
            weight: defaultWeight
          }))
        };
      });
      
      setExercises(formattedExercises);
    } catch (error) {
      console.error('Error fetching workout details:', error);
      Alert.alert('Error', 'Failed to load workout details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableExercises = async () => {
    try {
      const data = await getExercises();
      setAvailableExercises(data);
      setFilteredExercises(data);
    } catch (error) {
      console.error('Error fetching available exercises:', error);
    }
  };

  const handleSearchExercises = (query: string) => {
    setSearchQuery(query);
    if (query.trim() === '') {
      setFilteredExercises(availableExercises);
    } else {
      const filtered = availableExercises.filter(exercise =>
        exercise.name.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredExercises(filtered);
    }
  };

  const addExercise = (exercise: Exercise) => {
    const newExercise = {
      ...exercise,
      sets: Array(3).fill(0).map(() => ({ reps: 10, weight: 0 }))
    };
    
    setExercises(prev => [...prev, newExercise]);
    setShowExerciseSelector(false);
    setSearchQuery('');
    setFilteredExercises(availableExercises);
  };

  const removeExercise = (index: number) => {
    setExercises(prev => prev.filter((_, i) => i !== index));
  };

  const addSet = (exerciseIndex: number) => {
    setExercises(prev => {
      const updated = [...prev];
      const exercise = updated[exerciseIndex];
      const lastSet = exercise.sets[exercise.sets.length - 1] || { reps: 10, weight: 0 };
      
      // Add a new set with the same values as the last one
      exercise.sets = [...exercise.sets, { ...lastSet }];
      return updated;
    });
  };

  const removeSet = (exerciseIndex: number, setIndex: number) => {
    setExercises(prev => {
      const updated = [...prev];
      const exercise = updated[exerciseIndex];
      
      // Don't remove if it's the last set
      if (exercise.sets.length <= 1) {
        return prev;
      }
      
      exercise.sets = exercise.sets.filter((_, i) => i !== setIndex);
      return updated;
    });
  };

  const updateSet = (exerciseIndex: number, setIndex: number, field: 'reps' | 'weight', value: number) => {
    setExercises(prev => {
      const updated = [...prev];
      updated[exerciseIndex].sets[setIndex][field] = value;
      return updated;
    });
  };

  const handleSave = async () => {
    if (!workoutName.trim()) {
      Alert.alert('Error', 'Workout name cannot be empty');
      return;
    }

    if (exercises.length === 0) {
      Alert.alert('Error', 'Add at least one exercise to your workout');
      return;
    }

    setSaving(true);
    
    try {
      // Create properly formatted exercises for saving
      const formattedExercises = exercises.map((exercise, index) => {
        // Include all essential fields for each exercise
        return {
          id: exercise.id,
          name: exercise.name,
          // Store original sets array detail
          setsDetail: exercise.sets,
          // These fields are expected by the backend
          sets: exercise.sets.length,
          reps: Math.round(exercise.sets.reduce((sum, set) => sum + (set.reps || 0), 0) / exercise.sets.length) || 0,
          weight: Math.round(exercise.sets.reduce((sum, set) => sum + (set.weight || 0), 0) / exercise.sets.length) || 0,
          // Keep position if it exists or create a new one based on index
          position: exercise.position || (index + 1) * 10,
          // Include any other fields that might be needed
        };
      });

      // Construct the workout object with name and exercises array
      const updatedWorkout = {
        name: workoutName,
        exercises: formattedExercises
      };
      
      console.log('Saving workout:', JSON.stringify(updatedWorkout, null, 2));
      
      // Call the handler to update the workout
      const success = await routineHandlerRef.current.handleSaveEditedWorkout(workoutId, updatedWorkout);
      
      if (success) {
        // Add a delay to ensure backend processing completes
        setTimeout(() => {
          navigation.goBack();
        }, 500); // Increased delay to ensure state updates
      } else {
        Alert.alert('Error', 'Failed to save workout changes. Please try again.');
      }
    } catch (error) {
      console.error('Error saving workout:', error);
      Alert.alert('Error', 'An unexpected error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Workout</Text>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Icon name="check" size={24} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </View>
      
      <ScrollView style={styles.container}>
        <View style={styles.formGroup}>
          <Text style={styles.label}>Workout Name</Text>
          <TextInput
            style={styles.input}
            value={workoutName}
            onChangeText={setWorkoutName}
            placeholder="Enter workout name"
            placeholderTextColor={COLORS.text.secondary}
          />
        </View>
        
        <View style={styles.formGroup}>
          <View style={styles.exerciseHeader}>
            <Text style={styles.label}>Exercises</Text>
            <TouchableOpacity 
              style={styles.addExerciseButton}
              onPress={() => setShowExerciseSelector(true)}
            >
              <AntDesign name="plus" size={20} color={COLORS.text.onPrimary} />
              <Text style={styles.addExerciseText}>Add Exercise</Text>
            </TouchableOpacity>
          </View>
          
          {exercises.length === 0 ? (
            <View style={styles.emptyExercisesContainer}>
              <MaterialCommunityIcons name="dumbbell" size={50} color={COLORS.text.secondary} />
              <Text style={styles.emptyExercisesText}>No exercises added yet</Text>
              <Text style={styles.emptyExercisesSubtext}>Tap "Add Exercise" to build your workout</Text>
            </View>
          ) : (
            exercises.map((exercise, exerciseIndex) => (
              <View key={`${exercise.id}-${exerciseIndex}`} style={styles.exerciseItem}>
                <View style={styles.exerciseItemHeader}>
                  <Text style={styles.exerciseName}>{exercise.name}</Text>
                  <TouchableOpacity 
                    style={styles.removeButton}
                    onPress={() => removeExercise(exerciseIndex)}
                  >
                    <Feather name="trash-2" size={20} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
                
                {/* Set header row */}
                <View style={styles.setHeaderRow}>
                  <Text style={styles.setHeaderText}>SET</Text>
                  <Text style={styles.setHeaderText}>REPS</Text>
                  <Text style={styles.setHeaderText}>WEIGHT</Text>
                  <Text style={styles.setHeaderText}>ACTIONS</Text>
                </View>
                
                {/* Individual sets for this exercise */}
                {exercise.sets.map((set, setIndex) => (
                  <View key={`set-${setIndex}`} style={styles.setRow}>
                    <Text style={styles.setNumber}>{setIndex + 1}</Text>
                    
                    <TextInput
                      style={styles.setInput}
                      keyboardType="numeric"
                      value={set.reps.toString()}
                      onChangeText={(text) => updateSet(
                        exerciseIndex, 
                        setIndex, 
                        'reps', 
                        parseInt(text) || 0
                      )}
                    />
                    
                    <TextInput
                      style={styles.setInput}
                      keyboardType="numeric"
                      value={set.weight.toString()}
                      onChangeText={(text) => updateSet(
                        exerciseIndex, 
                        setIndex, 
                        'weight', 
                        parseFloat(text) || 0
                      )}
                    />
                    
                    <TouchableOpacity
                      style={[styles.setActionButton, exercise.sets.length <= 1 ? styles.disabledButton : {}]}
                      onPress={() => removeSet(exerciseIndex, setIndex)}
                      disabled={exercise.sets.length <= 1}
                    >
                      <AntDesign 
                        name="minus" 
                        size={16} 
                        color={exercise.sets.length <= 1 ? '#B3B3B3' : COLORS.error} 
                      />
                    </TouchableOpacity>
                  </View>
                ))}
                
                {/* Add set button */}
                <TouchableOpacity
                  style={styles.addSetButton}
                  onPress={() => addSet(exerciseIndex)}
                >
                  <AntDesign name="plus" size={16} color={COLORS.primary} />
                  <Text style={styles.addSetText}>Add Set</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>
      
      {showExerciseSelector && (
        <View style={styles.exerciseSelectorModal}>
          <View style={styles.exerciseSelectorContent}>
            <View style={styles.exerciseSelectorHeader}>
              <Text style={styles.exerciseSelectorTitle}>Select Exercise</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => {
                  setShowExerciseSelector(false);
                  setSearchQuery('');
                  setFilteredExercises(availableExercises);
                }}
              >
                <AntDesign name="close" size={24} color={COLORS.text.primary} />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={handleSearchExercises}
              placeholder="Search exercises..."
              placeholderTextColor={COLORS.text.secondary}
            />
            
            <FlatList
              data={filteredExercises}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.exerciseSelectItem}
                  onPress={() => addExercise(item)}
                >
                  <Text style={styles.exerciseSelectName}>{item.name}</Text>
                  <AntDesign name="plus" size={20} color={COLORS.primary} />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <View style={styles.emptySearchResults}>
                  <Text style={styles.emptySearchText}>No exercises found</Text>
                </View>
              }
            />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

// Add new styles for error state
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  headerContainer: {
    backgroundColor: COLORS.primary,
    paddingTop: 60,
    paddingBottom: SPACING.m,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.l,
  },
  headerTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text.onPrimary,
    textAlign: 'center',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  backButton: {
    padding: SPACING.s,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButton: {
    padding: SPACING.s,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    padding: SPACING.l,
    backgroundColor: COLORS.background,
  },
  formGroup: {
    marginBottom: SPACING.l,
  },
  label: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.primary,
    marginBottom: SPACING.s,
  },
  input: {
    ...TYPOGRAPHY.body1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
    color: COLORS.text.primary,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  addExerciseButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.primary,
    padding: SPACING.s,
    borderRadius: 8,
    alignItems: 'center',
  },
  addExerciseText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.xs,
  },
  emptyExercisesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
  },
  emptyExercisesText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.secondary,
    marginTop: SPACING.m,
    marginBottom: SPACING.xs,
  },
  emptyExercisesSubtext: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  exerciseItem: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    padding: SPACING.m,
    marginBottom: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exerciseItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  exerciseName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    flex: 1,
  },
  removeButton: {
    padding: SPACING.xs,
  },
  exerciseProperties: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  propertyContainer: {
    alignItems: 'center',
    flex: 1,
  },
  propertyLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  counterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 100,
  },
  counterButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterValue: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
    fontWeight: 'bold',
    minWidth: 30,
    textAlign: 'center',
  },
  exerciseSelectorModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  exerciseSelectorContent: {
    width: '90%',
    height: '70%',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: SPACING.l,
  },
  exerciseSelectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  exerciseSelectorTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text.primary,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  searchInput: {
    ...TYPOGRAPHY.body1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
    marginBottom: SPACING.m,
    color: COLORS.text.primary,
  },
  exerciseSelectItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.m,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  exerciseSelectName: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
  },
  emptySearchResults: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptySearchText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.secondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.background,
  },
  errorText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.error,
    marginBottom: SPACING.l,
    textAlign: 'center',
  },
  errorButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 8,
  },
  errorButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  setHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.xs,
    marginBottom: SPACING.s,
  },
  setHeaderText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    fontWeight: 'bold',
    textAlign: 'center',
    flex: 1,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.s,
  },
  setNumber: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.primary,
    textAlign: 'center',
    width: 30,
  },
  setInput: {
    ...TYPOGRAPHY.body1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.s,
    marginHorizontal: SPACING.xs,
    textAlign: 'center',
    flex: 1,
  },
  setActionButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.5,
    borderColor: '#CCCCCC',
  },
  addSetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.s,
    marginTop: SPACING.s,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    borderRadius: 8,
    backgroundColor: COLORS.primary + '10', // Slight primary color tint
  },
  addSetText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
    marginLeft: SPACING.xs,
  },
});

export default WorkoutEdit;
