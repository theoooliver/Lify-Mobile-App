import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getWorkout, updateWorkoutSession, completeWorkoutSession } from '../apiService';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../styles/StyleSystem';

interface Exercise {
  id: string;
  name: string;
  setCount?: number;
  defaultReps?: number;
  defaultWeight?: number;
}

interface ExerciseSet {
  id: string;
  setNumber: number;
  reps: number;
  weight: number;
  completed: boolean;
}

interface ExerciseProgress {
  exerciseId: string;
  sets: ExerciseSet[];
  completed: boolean;
}

interface WorkoutSessionProps {
  workoutId: string;
  sessionId: string;
  onComplete: () => void;
  onCancel: () => void;
}

const WorkoutSession = ({ workoutId, sessionId, onComplete, onCancel }: WorkoutSessionProps) => {
  const [loading, setLoading] = useState(true);
  const [workoutName, setWorkoutName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [exerciseProgress, setExerciseProgress] = useState<ExerciseProgress[]>([]);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState<Date>(new Date());
  const [elapsedTime, setElapsedTime] = useState(0);
  const [timerInterval, setTimerInterval] = useState<NodeJS.Timeout | null>(null);

  // Load workout details and initialize session
  useEffect(() => {
    fetchWorkoutDetails();
    startTimer();

    return () => {
      if (timerInterval) clearInterval(timerInterval);
    };
  }, []);

  // Auto-save progress periodically
  useEffect(() => {
    // Save progress every 30 seconds
    const autoSaveInterval = setInterval(() => {
      if (exerciseProgress.length > 0) {
        saveSessionProgress();
      }
    }, 30000); // 30 seconds
    
    return () => clearInterval(autoSaveInterval);
  }, [exerciseProgress, sessionId]);

  const startTimer = () => {
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((new Date().getTime() - sessionStartTime.getTime()) / 1000));
    }, 1000);
    setTimerInterval(interval);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const fetchWorkoutDetails = async () => {
    try {
      setLoading(true);
      const workoutData = await getWorkout(workoutId);
      setWorkoutName(workoutData.name);
      
      // Map exercise data to ensure consistent format
      const formattedExercises = workoutData.exercises.map((exercise: any) => ({
        id: exercise.id,
        name: exercise.name,
        setCount: exercise.sets || 3, // Use 'sets' from API or default to 3
        defaultReps: exercise.reps || 10, // Use 'reps' from API or default to 10
        defaultWeight: exercise.weight || 0 // Use 'weight' from API if available
      }));
      
      setExercises(formattedExercises);

      // Initialize exercise progress
      const progress = formattedExercises.map((exercise: Exercise) => {
        const setCount = exercise.setCount;
        const defaultReps = exercise.defaultReps;
        const defaultWeight = exercise.defaultWeight;

        const sets = Array.from({ length: setCount ?? 0 }, (_, i) => ({
          id: `${exercise.id}-set-${i}`,
          setNumber: i + 1,
          reps: defaultReps,
          weight: defaultWeight,
          completed: false
        }));

        return {
          exerciseId: exercise.id,
          sets,
          completed: false
        };
      });

      setExerciseProgress(progress);
    } catch (error) {
      console.error('Error fetching workout details:', error);
      Alert.alert('Error', 'Failed to load workout details');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentExercise = () => {
    if (exercises.length === 0) return null;
    return exercises[currentExerciseIndex];
  };

  const getCurrentProgress = () => {
    if (exerciseProgress.length === 0) return null;
    return exerciseProgress[currentExerciseIndex];
  };

  const updateSetReps = (setIndex: number, reps: number) => {
    setExerciseProgress(prev => {
      const updated = [...prev];
      updated[currentExerciseIndex].sets[setIndex].reps = reps;
      return updated;
    });
  };

  const updateSetWeight = (setIndex: number, weight: number) => {
    setExerciseProgress(prev => {
      const updated = [...prev];
      updated[currentExerciseIndex].sets[setIndex].weight = weight;
      return updated;
    });
  };

  const toggleSetCompletion = (setIndex: number) => {
    setExerciseProgress(prev => {
      const updated = [...prev];
      const currentSet = updated[currentExerciseIndex].sets[setIndex];
      currentSet.completed = !currentSet.completed;

      // Check if all sets are completed
      const allSetsCompleted = updated[currentExerciseIndex].sets.every(set => set.completed);
      updated[currentExerciseIndex].completed = allSetsCompleted;

      return updated;
    });

    // Save progress to backend
    saveSessionProgress();
  };

  const saveSessionProgress = async () => {
    try {
      await updateWorkoutSession(sessionId, {
        exerciseProgress,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error saving session progress:', error);
      Alert.alert('Sync Error', 'Could not save your progress to the server');
    }
  };

  const navigateToNextExercise = () => {
    if (currentExerciseIndex < exercises.length - 1) {
      setCurrentExerciseIndex(currentExerciseIndex + 1);
    }
  };

  const navigateToPreviousExercise = () => {
    if (currentExerciseIndex > 0) {
      setCurrentExerciseIndex(currentExerciseIndex - 1);
    }
  };

  const finishWorkout = async () => {
    try {
      setLoading(true);
      
      const allCompleted = exerciseProgress.every(ex => ex.completed);
      if (!allCompleted) {
        const confirm = await new Promise<boolean>(resolve => {
          Alert.alert(
            'Incomplete Workout',
            'You have not completed all exercises. Do you still want to finish the workout?',
            [
              { text: 'No', onPress: () => resolve(false) },
              { text: 'Yes', onPress: () => resolve(true) }
            ]
          );
        });
        
        if (!confirm) {
          setLoading(false);
          return;
        }
      }
      
      // Calculate total time
      const endTime = new Date();
      const totalTimeSeconds = Math.floor((endTime.getTime() - sessionStartTime.getTime()) / 1000);
      
      // Complete the session - use endTime instead of completedAt
      await completeWorkoutSession(sessionId, {
        exerciseProgress,
        totalTime: totalTimeSeconds,
        endTime: endTime.toISOString()
      });
      
      Alert.alert('Success', 'Workout completed successfully!');
      onComplete();
    } catch (error) {
      console.error('Error completing workout session:', error);
      Alert.alert('Error', 'Failed to complete the workout session');
    } finally {
      setLoading(false);
    }
  };

  const cancelWorkout = () => {
    Alert.alert(
      'Cancel Workout',
      'Are you sure you want to cancel this workout? Progress will not be saved.',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes', onPress: onCancel }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const currentExercise = getCurrentExercise();
  const currentProgress = getCurrentProgress();

  if (!currentExercise || !currentProgress) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>No exercise data available</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.workoutName}>{workoutName}</Text>
        <Text style={styles.timer}>{formatTime(elapsedTime)}</Text>
      </View>

      <View style={styles.navigationBar}>
        <TouchableOpacity 
          style={styles.navButton} 
          onPress={navigateToPreviousExercise}
          disabled={currentExerciseIndex === 0}
        >
          <Icon name="chevron-left" size={20} color={currentExerciseIndex === 0 ? "#ccc" : "#3D8E33"} />
        </TouchableOpacity>
        
        <Text style={styles.exerciseCounter}>
          {currentExerciseIndex + 1} / {exercises.length}
        </Text>
        
        <TouchableOpacity 
          style={styles.navButton} 
          onPress={navigateToNextExercise}
          disabled={currentExerciseIndex === exercises.length - 1}
        >
          <Icon name="chevron-right" size={20} color={currentExerciseIndex === exercises.length - 1 ? "#ccc" : "#3D8E33"} />
        </TouchableOpacity>
      </View>

      <View style={styles.exerciseContainer}>
        <Text style={styles.exerciseName}>{currentExercise.name}</Text>
        
        <ScrollView style={styles.setsContainer}>
          <View style={styles.setHeaderRow}>
            <Text style={styles.setHeaderCell}>SET</Text>
            <Text style={styles.setHeaderCell}>REPS</Text>
            <Text style={styles.setHeaderCell}>WEIGHT</Text>
            <Text style={styles.setHeaderCell}>DONE</Text>
          </View>
          
          {currentProgress.sets.map((set, index) => (
            <View key={set.id} style={styles.setRow}>
              <Text style={styles.setNumber}>{set.setNumber}</Text>
              
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={set.reps.toString()}
                onChangeText={(text) => updateSetReps(index, parseInt(text) || 0)}
              />
              
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={set.weight.toString()}
                onChangeText={(text) => updateSetWeight(index, parseInt(text) || 0)}
              />
              
              <TouchableOpacity
                style={[styles.checkButton, set.completed && styles.completedCheck]}
                onPress={() => toggleSetCompletion(index)}
              >
                {set.completed && <Icon name="check" size={16} color="#fff" />}
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.cancelButton} onPress={cancelWorkout}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.finishButton} onPress={finishWorkout}>
          <Text style={styles.finishButtonText}>Finish Workout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.error,
    textAlign: 'center',
  },
  container: {
    flex: 1,
    padding: SPACING.l,
    paddingTop: 100,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.l,
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.m,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  workoutName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  timer: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.secondary,
    backgroundColor: COLORS.primary + '20', // Adding transparency
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.xs,
    borderRadius: 8,
  },
  navigationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.m,
    padding: SPACING.s,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
  },
  navButton: {
    padding: SPACING.s,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  exerciseCounter: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
    fontWeight: 'bold',
  },
  exerciseContainer: {
    flex: 1,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: SPACING.m,
    marginBottom: SPACING.l,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  exerciseName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginBottom: SPACING.m,
    textAlign: 'center',
    paddingBottom: SPACING.s,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  setsContainer: {
    flex: 1,
  },
  setHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: SPACING.s,
    marginBottom: SPACING.s,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.primary + '10', // Light primary color
    padding: SPACING.s,
    borderRadius: 8,
  },
  setHeaderCell: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    color: COLORS.text.secondary,
    flex: 1,
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.s,
    marginBottom: SPACING.xs,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  setNumber: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
    width: 40,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  input: {
    ...TYPOGRAPHY.body1,
    flex: 1,
    backgroundColor: COLORS.background,
    textAlign: 'center',
    borderRadius: 8,
    padding: SPACING.s,
    marginHorizontal: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  completedCheck: {
    backgroundColor: COLORS.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.l,
  },
  cancelButton: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: 8,
    padding: SPACING.m,
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.s,
    backgroundColor: COLORS.background,
  },
  cancelButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  finishButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: SPACING.m,
    justifyContent: 'center',
    alignItems: 'center',
    flex: 2,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  finishButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    fontWeight: 'bold',
  },
});

export default WorkoutSession;
