import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Animated, Dimensions, TextInput } from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getWorkout, completeWorkoutSession } from '../apiService';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../styles/StyleSystem';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ExerciseSet {
  reps: number;
  weight: number;
}

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight: number;
  restTimer?: number;
  timerEnabled?: boolean;
  position?: number;
}

interface WorkoutData {
  id: string;
  name: string;
  exercises: Exercise[];
}

interface WorkoutSessionProps {
  workoutId: string;
  sessionId: string;
  onComplete: () => void;
  onCancel: () => void;
}

const WorkoutSession: React.FC<WorkoutSessionProps> = ({ 
  workoutId, 
  sessionId, 
  onComplete, 
  onCancel 
}) => {
  const [workout, setWorkout] = useState<WorkoutData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [completedSets, setCompletedSets] = useState<Record<string, boolean[]>>({});
  const [restTimerActive, setRestTimerActive] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [exerciseData, setExerciseData] = useState<Record<string, Array<{weight: number, reps: number}>>>({});
  
  const timerAnimation = useRef(new Animated.Value(0)).current;
  const sessionTimer = useRef<NodeJS.Timeout | null>(null);
  const restTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    sessionTimer.current = setInterval(() => {
      setSessionDuration(prev => prev + 1);
    }, 1000);

    return () => {
      if (sessionTimer.current) clearInterval(sessionTimer.current);
      if (restTimer.current) clearInterval(restTimer.current);
    };
  }, []);

  useEffect(() => {
    const fetchWorkout = async () => {
      try {
        setLoading(true);
        const data = await getWorkout(workoutId);
        
        if (data.exercises && Array.isArray(data.exercises)) {
            data.exercises.sort((a: Exercise, b: Exercise): number => {
            return (a.position || 0) - (b.position || 0);
            });
        }
        
        const initialCompletedSets: Record<string, boolean[]> = {};
        const initialExerciseData: Record<string, Array<{weight: number, reps: number}>> = {};
        
        data.exercises.forEach((exercise: Exercise) => {
          initialCompletedSets[exercise.id] = Array(exercise.sets).fill(false);
          initialExerciseData[exercise.id] = Array(exercise.sets).fill(null).map(() => ({
            weight: exercise.weight || 0,
            reps: exercise.reps || 0
          }));
        });
        
        setWorkout(data);
        setCompletedSets(initialCompletedSets);
        setExerciseData(initialExerciseData);
      } catch (error) {
        console.error('Error fetching workout for session:', error);
        Alert.alert('Error', 'Failed to load workout details');
      } finally {
        setLoading(false);
      }
    };

    fetchWorkout();
  }, [workoutId]);

  useEffect(() => {
    if (restTimerActive && timeRemaining > 0) {
      const interval = setInterval(() => {
        setTimeRemaining(prev => {
          const newValue = prev - 1;
          const currentExercise = workout?.exercises?.[currentExerciseIndex];
          const totalTime = currentExercise?.restTimer || 60;
          timerAnimation.setValue(1 - newValue / totalTime);
          return newValue;
        });
      }, 1000);
      
      restTimer.current = interval;

      return () => clearInterval(interval);
    } else if (timeRemaining === 0 && restTimerActive) {
      setRestTimerActive(false);
    }
  }, [restTimerActive, timeRemaining, currentExerciseIndex, workout]);

  const currentExercise = workout?.exercises?.[currentExerciseIndex];

  const handleSetComplete = (exerciseId: string, setIndex: number) => {
    setCompletedSets(prev => {
      const updatedSets = { ...prev };
      if (!updatedSets[exerciseId]) {
        console.warn(`Exercise ID ${exerciseId} not found in completedSets`);
        return prev;
      }
      const exerciseSets = [...updatedSets[exerciseId]];
      exerciseSets[setIndex] = true;
      updatedSets[exerciseId] = exerciseSets;
      return updatedSets;
    });

    if (!workout?.exercises) return;
    
    const exercise = workout.exercises.find(ex => ex.id === exerciseId);
    if (exercise?.timerEnabled && exercise?.restTimer && exercise.restTimer > 0) {
      setTimeRemaining(exercise.restTimer);
      setRestTimerActive(true);
      timerAnimation.setValue(0);
      
      Animated.timing(timerAnimation, {
        toValue: 1,
        duration: exercise.restTimer * 1000,
        useNativeDriver: false
      }).start();
    }
  };

  const skipRestTimer = () => {
    setRestTimerActive(false);
    setTimeRemaining(0);
    timerAnimation.setValue(1);
  };

  const handleNextExercise = () => {
    if (workout?.exercises && currentExerciseIndex < workout.exercises.length - 1) {
      setCurrentExerciseIndex(prev => prev + 1);
    }
  };

  const handlePreviousExercise = () => {
    if (currentExerciseIndex > 0) {
      setCurrentExerciseIndex(prev => prev - 1);
    }
  };

  const isExerciseComplete = (exerciseId: string): boolean => {
    const sets = completedSets[exerciseId];
    return sets ? sets.every(set => set === true) : false;
  };

  const areAllExercisesComplete = (): boolean => {
    if (!workout?.exercises) return false;
    return workout.exercises.every(exercise => isExerciseComplete(exercise.id));
  };

  const handleCompleteWorkout = async () => {
    try {
      if (!workout?.exercises) {
        Alert.alert('Error', 'No exercises found in workout');
        return;
      }

      await completeWorkoutSession(sessionId, {
        totalTime: sessionDuration,
        exerciseProgress: workout.exercises.map(exercise => ({
          exerciseId: exercise.id,
          name: exercise.name,
          completed: isExerciseComplete(exercise.id),
          sets: exerciseData[exercise.id] || Array(exercise.sets).fill({
            reps: exercise.reps,
            weight: exercise.weight
          })
        }))
      });
      
      if (sessionTimer.current) clearInterval(sessionTimer.current);
      if (restTimer.current) clearInterval(restTimer.current);
      
      onComplete();
    } catch (error) {
      console.error('Error completing workout:', error);
      Alert.alert('Error', 'Failed to save workout data');
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const updateWeight = (exerciseId: string, setIndex: number, value: string) => {
    const numericValue = value.replace(/[^0-9.]/g, '');
    const weight = parseFloat(numericValue) || 0;
    
    setExerciseData(prev => {
      const updated = { ...prev };
      if (!updated[exerciseId]) return prev;
      
      const sets = [...updated[exerciseId]];
      sets[setIndex] = {
        ...sets[setIndex],
        weight
      };
      updated[exerciseId] = sets;
      return updated;
    });
  };
  
  const updateReps = (exerciseId: string, setIndex: number, value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    const reps = parseInt(numericValue) || 0;
    
    setExerciseData(prev => {
      const updated = { ...prev };
      if (!updated[exerciseId]) return prev;
      
      const sets = [...updated[exerciseId]];
      sets[setIndex] = {
        ...sets[setIndex],
        reps
      };
      updated[exerciseId] = sets;
      return updated;
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading workout session...</Text>
      </View>
    );
  }

  if (!workout || !workout.exercises) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons name="alert-circle-outline" size={48} color={COLORS.error} />
        <Text style={styles.errorText}>Could not load workout data</Text>
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
          <Text style={styles.cancelButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.contentScrollView} contentContainerStyle={styles.contentContainer}>
        <Text style={styles.title}>{workout.name}</Text>
        <Text style={styles.sessionTime}>Session time: {formatTime(sessionDuration)}</Text>
        
        <View style={styles.exerciseProgress}>
          <Text style={styles.progressText}>
            Exercise {currentExerciseIndex + 1} of {workout.exercises.length}
          </Text>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${(currentExerciseIndex + 1) / workout.exercises.length * 100}%` }
              ]} 
            />
          </View>
        </View>
        
        {currentExercise && (
          <View style={styles.currentExerciseContainer}>
            <Text style={styles.exerciseName}>{currentExercise.name}</Text>
            
            <View style={styles.setsContainer}>
              <View style={styles.headerRow}>
                <Text style={styles.setHeader}>Set</Text>
                <Text style={styles.weightHeader}>Weight</Text>
                <Text style={styles.repsHeader}>Reps</Text>
                <Text style={styles.actionHeader}>Done</Text>
              </View>
              
              {Array.from({ length: currentExercise.sets || 0 }).map((_, index) => (
                <View 
                  key={index} 
                  style={[
                    styles.setRow,
                    completedSets[currentExercise.id]?.[index] && styles.completedSetRow
                  ]}
                >
                  <Text style={styles.setText}>{index + 1}</Text>
                  
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[
                        styles.input,
                        completedSets[currentExercise.id]?.[index] && styles.completedInput
                      ]}
                      value={exerciseData[currentExercise.id]?.[index]?.weight.toString() || '0'}
                      onChangeText={(value) => updateWeight(currentExercise.id, index, value)}
                      keyboardType="numeric"
                      editable={!completedSets[currentExercise.id]?.[index]}
                    />
                  </View>
                  
                  <View style={styles.inputContainer}>
                    <TextInput
                      style={[
                        styles.input,
                        completedSets[currentExercise.id]?.[index] && styles.completedInput
                      ]}
                      value={exerciseData[currentExercise.id]?.[index]?.reps.toString() || '0'}
                      onChangeText={(value) => updateReps(currentExercise.id, index, value)}
                      keyboardType="numeric"
                      editable={!completedSets[currentExercise.id]?.[index]}
                    />
                  </View>
                  
                  <TouchableOpacity 
                    style={[
                      styles.completeButton,
                      completedSets[currentExercise.id]?.[index] && styles.completedButton
                    ]}
                    onPress={() => handleSetComplete(currentExercise.id, index)}
                    disabled={completedSets[currentExercise.id]?.[index]}
                  >
                    {completedSets[currentExercise.id]?.[index] ? (
                      <MaterialCommunityIcons name="check" size={24} color={COLORS.text.onPrimary} />
                    ) : (
                      <MaterialCommunityIcons name="check-bold" size={24} color={COLORS.text.onPrimary} />
                    )}
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {currentExercise.timerEnabled && currentExercise.restTimer && currentExercise.restTimer > 0 && (
              <View style={styles.timerInfoContainer}>
                <MaterialCommunityIcons name="timer-outline" size={16} color={COLORS.text.secondary} />
                <Text style={styles.timerInfoText}>
                  Rest: {currentExercise.restTimer} seconds between sets
                </Text>
              </View>
            )}
            
            <View style={styles.exerciseNavigation}>
              <TouchableOpacity 
                style={[styles.navButton, currentExerciseIndex === 0 && styles.disabledButton]}
                onPress={handlePreviousExercise}
                disabled={currentExerciseIndex === 0}
              >
                <MaterialCommunityIcons 
                  name="arrow-left" 
                  size={24} 
                  color={currentExerciseIndex === 0 ? COLORS.text.tertiary : COLORS.primary} 
                />
                <Text style={[
                  styles.navButtonText,
                  currentExerciseIndex === 0 && styles.disabledButtonText
                ]}>
                  Previous
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.navButton, 
                  currentExerciseIndex === workout.exercises.length - 1 && styles.disabledButton
                ]}
                onPress={handleNextExercise}
                disabled={currentExerciseIndex === workout.exercises.length - 1}
              >
                <Text style={[
                  styles.navButtonText,
                  currentExerciseIndex === workout.exercises.length - 1 && styles.disabledButtonText
                ]}>
                  Next
                </Text>
                <MaterialCommunityIcons 
                  name="arrow-right" 
                  size={24} 
                  color={currentExerciseIndex === workout.exercises.length - 1 ? COLORS.text.tertiary : COLORS.primary} 
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
      
      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={styles.cancelButton} 
          onPress={onCancel}
        >
          <MaterialCommunityIcons name="close-circle-outline" size={18} color={COLORS.text.onPrimary} />
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[
            styles.completeWorkoutButton, 
            !areAllExercisesComplete() && styles.disabledCompleteButton
          ]}
          onPress={handleCompleteWorkout}
          disabled={!areAllExercisesComplete()}
        >
          <MaterialCommunityIcons name="check-circle-outline" size={18} color={COLORS.text.onPrimary} />
          <Text style={[
            styles.completeWorkoutText,
            !areAllExercisesComplete() && styles.disabledCompleteText
          ]}>
            Complete
          </Text>
        </TouchableOpacity>
      </View>
      
      {restTimerActive && (
        <View style={styles.restTimerOverlay}>
          <View style={styles.restTimerContainer}>
            <Text style={styles.restTimerTitle}>Rest Timer</Text>
            <Text style={styles.restTimerText}>{formatTime(timeRemaining)}</Text>
            
            <View style={styles.timerAdjustButtons}>
              <TouchableOpacity 
                style={styles.adjustTimerButton} 
                onPress={() => {
                  const newTime = Math.max(0, timeRemaining - 15);
                  setTimeRemaining(newTime);
                  const currentExercise = workout?.exercises?.[currentExerciseIndex];
                  const totalTime = currentExercise?.restTimer || 60;
                  timerAnimation.setValue(1 - newTime / totalTime);
                }}
              >
                <Text style={styles.adjustTimerButtonText}>-15s</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.adjustTimerButton} 
                onPress={() => {
                  const newTime = timeRemaining + 15;
                  setTimeRemaining(newTime);
                  const currentExercise = workout?.exercises?.[currentExerciseIndex];
                  const totalTime = currentExercise?.restTimer || 60;
                  timerAnimation.setValue(1 - newTime / totalTime);
                }}
              >
                <Text style={styles.adjustTimerButtonText}>+15s</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.timerProgressContainer}>
              <Animated.View 
                style={[
                  styles.timerProgressBar,
                  {
                    width: timerAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%']
                    })
                  }
                ]}
              />
            </View>
            
            <TouchableOpacity style={styles.skipButton} onPress={skipRestTimer}>
              <Text style={styles.skipButtonText}>Skip</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SPACING.l,
    paddingTop: 80,
  },
  contentScrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: SPACING.xxl,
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
    padding: SPACING.xl,
  },
  errorText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.error,
    textAlign: 'center',
    marginVertical: SPACING.l,
  },
  loadingText: {
    ...TYPOGRAPHY.body1,
    marginTop: SPACING.m,
    color: COLORS.text.secondary,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    marginBottom: SPACING.s,
  },
  sessionTime: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.secondary,
    marginBottom: SPACING.l,
  },
  exerciseProgress: {
    marginBottom: SPACING.l,
  },
  progressText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    marginBottom: SPACING.xs,
  },
  progressBar: {
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  currentExerciseContainer: {
    ...COMPONENTS.card,
    marginBottom: SPACING.l,
  },
  exerciseName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginBottom: SPACING.m,
  },
  setsContainer: {
    marginBottom: SPACING.m,
  },
  headerRow: {
    flexDirection: 'row',
    marginBottom: SPACING.s,
    paddingBottom: SPACING.s,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  setHeader: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    flex: 1,
    color: COLORS.text.secondary,
  },
  setText: {
    ...TYPOGRAPHY.body1,
    flex: 1,
    color: COLORS.text.primary,
  },
  weightHeader: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    flex: 1,
    color: COLORS.text.secondary,
  },
  repsHeader: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    flex: 1,
    color: COLORS.text.secondary,
  },
  actionHeader: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    flex: 1,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.s,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  completedSetRow: {
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    borderRadius: 8,
  },
  inputContainer: {
    flex: 1,
    paddingHorizontal: SPACING.xs,
  },
  input: {
    ...TYPOGRAPHY.body1,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: SPACING.xs,
    textAlign: 'center',
  },
  completedInput: {
    borderColor: COLORS.success,
    backgroundColor: 'rgba(76, 175, 80, 0.05)',
    color: COLORS.success,
  },
  completeButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    padding: SPACING.s,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 50,
  },
  completedButton: {
    backgroundColor: COLORS.success,
  },
  completeButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  timerInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    paddingTop: SPACING.s,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  timerInfoText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    marginLeft: SPACING.xs,
    fontStyle: 'italic',
  },
  exerciseNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.m,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.m,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
  },
  disabledButton: {
    backgroundColor: COLORS.surfaceLight,
    opacity: 0.5,
  },
  navButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
    marginHorizontal: SPACING.xs,
  },
  disabledButtonText: {
    color: COLORS.text.tertiary,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.m,
    paddingTop: SPACING.m,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cancelButton: {
    backgroundColor: COLORS.error,
    paddingVertical: SPACING.s,
    paddingHorizontal: SPACING.m,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.s,
    justifyContent: 'center',
  },
  cancelButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.xs,
    fontSize: 14,
  },
  completeWorkoutButton: {
    backgroundColor: COLORS.success,
    paddingVertical: SPACING.s,
    paddingHorizontal: SPACING.m,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginLeft: SPACING.s,
    justifyContent: 'center',
  },
  completeWorkoutText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.xs,
    fontSize: 14,
  },
  disabledCompleteButton: {
    backgroundColor: COLORS.border,
  },
  disabledCompleteText: {
    color: COLORS.text.tertiary,
  },
  restTimerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  restTimerContainer: {
    backgroundColor: COLORS.background,
    padding: SPACING.xl,
    borderRadius: 16,
    width: SCREEN_WIDTH * 0.8,
    alignItems: 'center',
  },
  restTimerTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginBottom: SPACING.m,
  },
  restTimerText: {
    ...TYPOGRAPHY.h1,
    fontSize: 48,
    color: COLORS.text.primary,
    marginVertical: SPACING.l,
  },
  timerAdjustButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '80%',
    marginBottom: SPACING.m,
  },
  adjustTimerButton: {
    backgroundColor: COLORS.surfaceLight,
    paddingVertical: SPACING.s,
    paddingHorizontal: SPACING.m,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
    minWidth: 80,
    alignItems: 'center',
  },
  adjustTimerButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
    fontSize: 16,
  },
  timerProgressContainer: {
    width: '100%',
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: SPACING.l,
  },
  timerProgressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  skipButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.xl,
    borderRadius: 8,
  },
  skipButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
});

export default WorkoutSession;
