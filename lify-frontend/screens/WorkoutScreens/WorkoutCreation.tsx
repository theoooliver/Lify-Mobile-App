import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet, ActivityIndicator, Modal } from 'react-native';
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
}

const WorkoutCreation = ({ navigation }: { navigation: any }) => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<SelectedExercise[]>([]);
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchExercises = async () => {
    try {
      setLoading(true);
      const data = await getExercises();
      setExercises(data);
    } catch (error) {
      console.error('Error fetching exercises:', error);
      Alert.alert('Error', 'Failed to load exercises. Please try again.');
    } finally {
      setLoading(false);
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

      const exercisesWithSetsAndReps = selectedExercises.map((exercise, index) => ({
        id: exercise.id,
        name: exercise.name,
        sets: Number(exercise.sets),
        reps: Number(exercise.reps),
        restTimer: Number(exercise.restTimer),
        timerEnabled: true, // Always enable timer by default
        position: index, // Add position to maintain exercise order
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
    setSelectedExercises((prev) => [
      ...prev,
      { 
        id: exercise.id, 
        name: exercise.name, 
        sets: '3', // Default value
        reps: '10', // Default value
        restTimer: '60', // Default rest time is 60 seconds
      },
    ]);
    setExerciseModalVisible(false);
    setSearchQuery('');
  };

  const handleRemoveExercise = (id: string) => {
    setSelectedExercises(prev => prev.filter(exercise => exercise.id !== id));
  };

  const handleSetField = (id: string, field: 'sets' | 'reps' | 'restTimer', value: string) => {
    setSelectedExercises((prev) =>
      prev.map((exercise) =>
        exercise.id === id ? { ...exercise, [field]: value } : exercise
      )
    );
  };

  const filteredExercises = exercises.filter(exercise => 
    exercise.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        
        {selectedExercises.length > 0 && (
          <View style={styles.selectedExercisesContainer}>
            <Text style={styles.sectionTitle}>Exercises</Text>
            {selectedExercises.map((exercise, index) => (
              <View key={exercise.id} style={styles.selectedExerciseCard}>
                <View style={styles.exerciseHeaderRow}>
                  <Text style={styles.selectedExerciseName}>{index + 1}. {exercise.name}</Text>
                  <TouchableOpacity 
                    style={styles.removeExerciseButton}
                    onPress={() => handleRemoveExercise(exercise.id)}
                  >
                    <MaterialCommunityIcons name="close-circle" size={22} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
                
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
                  <Text style={styles.inputLabel}>Rest Timer (seconds)</Text>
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
                </View>
              </View>
            ))}
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.addExerciseButton} 
          onPress={() => setExerciseModalVisible(true)}
        >
          <MaterialCommunityIcons name="plus-circle" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
          <Text style={styles.buttonText}>Add Exercise</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[
            styles.createButton,
            (!newRoutineName.trim() || selectedExercises.length === 0) && styles.disabledButton
          ]} 
          onPress={handleCreateRoutine}
          disabled={!newRoutineName.trim() || selectedExercises.length === 0}
        >
          <MaterialCommunityIcons name="content-save" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
          <Text style={styles.buttonText}>Create Routine</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Exercise Selection Modal */}
      <Modal
        visible={exerciseModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setExerciseModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select an Exercise</Text>
              <TouchableOpacity 
                style={styles.closeModalButton}
                onPress={() => {
                  setExerciseModalVisible(false);
                  setSearchQuery('');
                }}
              >
                <MaterialCommunityIcons name="close" size={24} color={COLORS.text.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <MaterialCommunityIcons name="magnify" size={20} color={COLORS.text.secondary} style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search exercises..."
                placeholderTextColor={COLORS.text.tertiary}
                autoCapitalize="none"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity 
                  style={styles.clearSearchButton}
                  onPress={() => setSearchQuery('')}
                >
                  <MaterialCommunityIcons name="close-circle" size={18} color={COLORS.text.tertiary} />
                </TouchableOpacity>
              )}
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading exercises...</Text>
              </View>
            ) : (
              <ScrollView style={styles.exerciseListModal}>
                {filteredExercises.length === 0 ? (
                  <Text style={styles.noResultsText}>
                    {searchQuery.length > 0 
                      ? `No exercises found matching "${searchQuery}"`
                      : "No exercises available"}
                  </Text>
                ) : (
                  filteredExercises.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.exerciseItemModal}
                      onPress={() => handleSelectExercise(item)}
                    >
                      <MaterialCommunityIcons name="dumbbell" size={16} color={COLORS.primary} style={styles.exerciseIcon} />
                      <Text style={styles.exerciseItemText}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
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
  buttonIcon: {
    marginRight: SPACING.xs,
  },
  buttonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.m,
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
  exerciseHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  selectedExerciseName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    flex: 1,
  },
  removeExerciseButton: {
    padding: SPACING.xs,
  },
  exerciseInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: -SPACING.xs, // Compensate for the input group margins
  },
  exerciseInputGroup: {
    flex: 1,
    marginHorizontal: SPACING.m, // Increased margin between inputs
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
  },
  exerciseInput: {
    height: 50, // Taller input field
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: SPACING.m, // More horizontal padding
    textAlign: 'center', // Center the text
    minWidth: 80, // Ensure minimum width
  },
  restTimerSection: {
    marginTop: SPACING.m,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.m,
  },
  timerInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.s,
  },
  timerInput: {
    width: 100, // Wider input field
    height: 50, // Taller for better touch target
    textAlign: 'center',
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: SPACING.m,
  },
  secondsLabel: {
    ...TYPOGRAPHY.body2,
    marginLeft: SPACING.s,
    color: COLORS.text.secondary,
  },
  addExerciseButton: {
    ...COMPONENTS.primaryButton,
    marginBottom: SPACING.l,
  },
  createButton: {
    ...COMPONENTS.primaryButton,
    backgroundColor: COLORS.success,
    marginTop: SPACING.m,
  },
  disabledButton: {
    opacity: 0.6,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: SPACING.l,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  closeModalButton: {
    padding: SPACING.xs,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: SPACING.l,
    paddingHorizontal: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
    height: 45,
  },
  searchIcon: {
    marginRight: SPACING.s,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: COLORS.text.primary,
  },
  clearSearchButton: {
    padding: SPACING.xs,
  },
  exerciseListModal: {
    maxHeight: 400,
  },
  exerciseItemModal: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.s,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  exerciseIcon: {
    marginRight: SPACING.m,
  },
  exerciseItemText: {
    ...TYPOGRAPHY.body1,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    marginTop: SPACING.m,
  },
  noResultsText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.secondary,
    textAlign: 'center',
    padding: SPACING.xl,
    fontStyle: 'italic',
  },
});

export default WorkoutCreation;
