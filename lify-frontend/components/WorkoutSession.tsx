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
        <ActivityIndicator size="large" color="#3D8E33" />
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
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: 'red',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  workoutName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3D8E33',
  },
  timer: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#3D8E33',
  },
  navigationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  navButton: {
    padding: 10,
  },
  exerciseCounter: {
    fontSize: 16,
    fontWeight: '600',
  },
  exerciseContainer: {
    flex: 1,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
  },
  exerciseName: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  setsContainer: {
    flex: 1,
  },
  setHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    paddingBottom: 10,
    marginBottom: 10,
  },
  setHeaderCell: {
    flex: 1,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  setNumber: {
    flex: 1,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 8,
    textAlign: 'center',
    marginHorizontal: 5,
  },
  checkButton: {
    flex: 1,
    height: 35,
    borderWidth: 1,
    borderColor: '#3D8E33',
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedCheck: {
    backgroundColor: '#3D8E33',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f44336',
    padding: 15,
    borderRadius: 10,
    marginRight: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  finishButton: {
    flex: 2,
    backgroundColor: '#3D8E33',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  finishButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default WorkoutSession;
