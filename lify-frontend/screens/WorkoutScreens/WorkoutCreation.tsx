import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet, ActivityIndicator, Switch } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getExercises, createWorkout } from '../../apiService';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';

interface Exercise {
  id: string;
  name: string;
}

interface SelectedExercise {
  id: string;
  name: string;
  sets: string; // User-defined sets
  reps: string; // User-defined reps
  restTimer: string; // Rest time in seconds
  timerEnabled: boolean; // Whether timer is enabled
}

const WorkoutCreation = ({ navigation }: { navigation: any }) => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<SelectedExercise[]>([]);
  const [exerciseDropdownVisible, setExerciseDropdownVisible] = useState(false);

  const fetchExercises = async () => {
    try {
      const data = await getExercises();
      setExercises(data);
    } catch (error) {
      console.error('Error fetching exercises:', error);
    }
  };

  const handleCreateRoutine = async () => {
    try {
      if (!newRoutineName.trim()) {
        Alert.alert('Error', 'Please provide a routine name.');
        return;
      }

      if (selectedExercises.length === 0) {
        Alert.alert('Error', 'Please select at least one exercise.');
        return;
      }

      const exercisesWithSetsAndReps = selectedExercises.map((exercise) => ({
        id: exercise.id,
        name: exercise.name,
        sets: Number(exercise.sets),
        reps: Number(exercise.reps),
        restTimer: Number(exercise.restTimer),
        timerEnabled: exercise.timerEnabled,
      }));

      await createWorkout({
        name: newRoutineName,
        exercises: exercisesWithSetsAndReps,
      });

      navigation.navigate('WorkoutMain'); // Navigate back to WorkoutMain
    } catch (error) {
      console.error('Error creating routine:', error);
      Alert.alert('Error', 'Failed to create routine. Please try again.');
    }
  };

  const handleSelectExercise = (exercise: Exercise) => {
    const alreadySelected = selectedExercises.find((e) => e.id === exercise.id);

    if (alreadySelected) {
      setSelectedExercises((prev) => prev.filter((e) => e.id !== exercise.id));
    } else {
      setSelectedExercises((prev) => [
        ...prev,
        { 
          id: exercise.id, 
          name: exercise.name, 
          sets: '', 
          reps: '',
          restTimer: '60', // Default rest time is 60 seconds
          timerEnabled: true // Default timer is enabled
        },
      ]);
    }
  };

  const handleSetField = (id: string, field: 'sets' | 'reps' | 'restTimer', value: string) => {
    setSelectedExercises((prev) =>
      prev.map((exercise) =>
        exercise.id === id ? { ...exercise, [field]: value } : exercise
      )
    );
  };

  const handleToggleTimer = (id: string, enabled: boolean) => {
    setSelectedExercises((prev) =>
      prev.map((exercise) =>
        exercise.id === id ? { ...exercise, timerEnabled: enabled } : exercise
      )
    );
  };

  useEffect(() => {
    fetchExercises();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Icon name="arrow-left" size={24} color={COLORS.primary} />
      </TouchableOpacity>
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Create New Routine</Text>
        
        <View style={styles.inputContainer}>
          <MaterialCommunityIcons name="dumbbell" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
          <TextInput
            style={styles.input}
            value={newRoutineName}
            onChangeText={setNewRoutineName}
            placeholder="Routine Name"
            placeholderTextColor={COLORS.text.tertiary}
          />
        </View>
        
        <TouchableOpacity
          style={styles.selectExercisesButton}
          onPress={() => setExerciseDropdownVisible(!exerciseDropdownVisible)}
        >
          <MaterialCommunityIcons name="playlist-plus" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
          <Text style={styles.buttonText}>Select Exercises</Text>
        </TouchableOpacity>
        
        {exerciseDropdownVisible && (
          <View style={styles.exerciseListContainer}>
            <Text style={styles.sectionTitle}>Available Exercises</Text>
            {exercises.length === 0 ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <ScrollView style={styles.exerciseList} nestedScrollEnabled={true}>
                {exercises.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.exerciseItem,
                      selectedExercises.some((e) => e.id === item.id) && styles.selectedExerciseItem,
                    ]}
                    onPress={() => handleSelectExercise(item)}
                  >
                    <Text 
                      style={[
                        styles.exerciseItemText,
                        selectedExercises.some((e) => e.id === item.id) && styles.selectedExerciseItemText
                      ]}
                    >
                      {item.name}
                    </Text>
                    {selectedExercises.some((e) => e.id === item.id) && (
                      <MaterialCommunityIcons name="check" size={18} color={COLORS.text.onPrimary} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        )}
        
        {selectedExercises.length > 0 && (
          <View style={styles.selectedExercisesContainer}>
            <Text style={styles.sectionTitle}>Selected Exercises</Text>
            {selectedExercises.map((exercise) => (
              <View key={exercise.id} style={styles.selectedExerciseCard}>
                <Text style={styles.selectedExerciseName}>{exercise.name}</Text>
                
                <View style={styles.exerciseInputRow}>
                  <View style={styles.exerciseInputGroup}>
                    <Text style={styles.inputLabel}>Sets</Text>
                    <TextInput
                      style={styles.exerciseInput}
                      value={exercise.sets}
                      onChangeText={(value) => handleSetField(exercise.id, 'sets', value)}
                      placeholder="Sets"
                      placeholderTextColor={COLORS.text.tertiary}
                      keyboardType="numeric"
                    />
                  </View>
                  
                  <View style={styles.exerciseInputGroup}>
                    <Text style={styles.inputLabel}>Reps</Text>
                    <TextInput
                      style={styles.exerciseInput}
                      value={exercise.reps}
                      onChangeText={(value) => handleSetField(exercise.id, 'reps', value)}
                      placeholder="Reps"
                      placeholderTextColor={COLORS.text.tertiary}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
                
                <View style={styles.restTimerSection}>
                  <View style={styles.timerToggleContainer}>
                    <Text style={styles.inputLabel}>Rest Timer</Text>
                    <Switch
                      value={exercise.timerEnabled}
                      onValueChange={(enabled) => handleToggleTimer(exercise.id, enabled)}
                      trackColor={{ false: COLORS.border, true: COLORS.primary }}
                      thumbColor={exercise.timerEnabled ? COLORS.success : COLORS.text.tertiary}
                    />
                  </View>
                  
                  {exercise.timerEnabled && (
                    <View style={styles.timerInputContainer}>
                      <TextInput
                        style={styles.timerInput}
                        value={exercise.restTimer}
                        onChangeText={(value) => handleSetField(exercise.id, 'restTimer', value)}
                        placeholder="60"
                        placeholderTextColor={COLORS.text.tertiary}
                        keyboardType="numeric"
                        maxLength={3}
                      />
                      <Text style={styles.secondsLabel}>seconds</Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.createButton} 
          onPress={handleCreateRoutine}
          disabled={!newRoutineName.trim() || selectedExercises.length === 0}
        >
          <MaterialCommunityIcons name="content-save" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
          <Text style={styles.buttonText}>Create Routine</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  scrollContent: {
    paddingTop: 100,
    paddingHorizontal: SPACING.l,
    paddingBottom: SPACING.xxl,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    marginBottom: SPACING.l,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: SPACING.m,
  },
  inputIcon: {
    marginRight: SPACING.m,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 16,
    color: COLORS.text.primary,
  },
  selectExercisesButton: {
    ...COMPONENTS.primaryButton,
    marginTop: SPACING.s,
    marginBottom: SPACING.l,
  },
  buttonIcon: {
    marginRight: SPACING.xs,
  },
  buttonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  exerciseListContainer: {
    marginBottom: SPACING.l,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.m,
  },
  exerciseList: {
    maxHeight: 200,
  },
  exerciseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.s,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  selectedExerciseItem: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
  },
  exerciseItemText: {
    ...TYPOGRAPHY.body1,
  },
  selectedExerciseItemText: {
    color: COLORS.text.onPrimary,
  },
  selectedExercisesContainer: {
    marginBottom: SPACING.l,
  },
  selectedExerciseCard: {
    ...COMPONENTS.card,
    marginBottom: SPACING.m,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  selectedExerciseName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginBottom: SPACING.m,
  },
  exerciseInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  exerciseInputGroup: {
    flex: 1,
    marginHorizontal: SPACING.xs,
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
  },
  exerciseInput: {
    ...COMPONENTS.input,
    height: 45,
  },
  restTimerSection: {
    marginTop: SPACING.m,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.m,
  },
  timerToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.s,
  },
  timerInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timerInput: {
    ...COMPONENTS.input,
    width: 80,
    height: 40,
    textAlign: 'center',
  },
  secondsLabel: {
    ...TYPOGRAPHY.body2,
    marginLeft: SPACING.s,
    color: COLORS.text.secondary,
  },
  createButton: {
    ...COMPONENTS.primaryButton,
    backgroundColor: COLORS.success,
    marginTop: SPACING.l,
  },
});

export default WorkoutCreation;
