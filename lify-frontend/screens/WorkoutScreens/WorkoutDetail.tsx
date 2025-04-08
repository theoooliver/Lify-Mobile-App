import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Alert, StatusBar } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getWorkout, createWorkoutSession, endWorkoutSession, getLastCompletedSession } from '../../apiService';
import WorkoutSession from '../../components/WorkoutSession';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';

interface Set {
  id: string;
  weight: number;
  reps: number;
}

interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight?: number;
  timerEnabled?: boolean;
  restTimer?: number;
}

interface LastSessionData {
  exerciseProgress: {
    exerciseId: string;
    sets: {
      reps: number;
      weight: number;
    }[];
    completed: boolean;
  }[];
  endTime: string; // Changed from completedAt to endTime
}

const WorkoutDetail = ({ route, navigation }: { route: any, navigation: any }) => {
  const { workoutId } = route.params;
  const [workout, setWorkout] = useState<{ name: string, exercises: Exercise[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [orderedExerciseIds, setOrderedExerciseIds] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [lastSessionData, setLastSessionData] = useState<LastSessionData | null>(null);
  const [loadingLastSession, setLoadingLastSession] = useState(false);

  useEffect(() => {
    const loadWorkoutDetails = async () => {
      try {
        setLoading(true);
        console.log('Fetching workout details for ID:', workoutId);
        const workoutData = await getWorkout(workoutId);
        
        // Debug log the full workout data structure
        console.log('Received workout data:', JSON.stringify(workoutData, null, 2));
        
        // Enhanced error handling for empty exercises
        if (!workoutData.exercises || !Array.isArray(workoutData.exercises) || workoutData.exercises.length === 0) {
          console.error('No exercises found in workout data, but preview shows exercises. This may be a data sync issue.');
          
          // Try to get preview data from the route params if available
          const previewData = route.params?.exercisePreview;
          if (previewData) {
            console.log('Using preview data from route params:', previewData);
            
            // Create dummy exercises from preview data
            workoutData.exercises = [{
              id: 'placeholder-1',
              name: 'Loading exercises...',
              sets: 3, 
              reps: 10
            }];
          }
        }
        
        setWorkout(workoutData);
        
        // Try to fetch the last completed session for this workout
        try {
          console.log('Attempting to fetch last session data for workout:', workoutId);
          const lastSessionData = await getLastCompletedSession(workoutId);
          if (lastSessionData) {
            console.log('Successfully retrieved last session data:', JSON.stringify(lastSessionData, null, 2));
            setLastSessionData(lastSessionData);
          } else {
            console.log('No previous session data found for this workout');
          }
        } catch (sessionError) {
          console.error('Error fetching last session:', sessionError);
        }
      } catch (error) {
        console.error('Error loading workout details:', error);
        Alert.alert('Error', 'Failed to load workout details');
      } finally {
        setLoading(false);
      }
    };

    if (workoutId) {
      loadWorkoutDetails();
    }
  }, [workoutId]);

  const getOrderedExerciseIds = () => {
    return workout?.exercises.map((exercise) => exercise.id) || [];
  };

  useEffect(() => {
    navigation.setParams({ orderedExerciseIds: getOrderedExerciseIds() });
  }, [workout]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isSessionActive) {
      interval = setInterval(() => setTimer((prev) => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isSessionActive]);

  useEffect(() => {
    if (route.params?.startRoutine && !isSessionActive) {
      console.log('Starting routine automatically...');
      setSessionId(route.params.sessionId);
      setIsSessionActive(true);
    }
  }, [route.params?.startRoutine]);

  useEffect(() => {
    if (route.params?.startRoutine && route.params?.sessionId && !isSessionActive) {
      console.log('Starting routine automatically...');
      setSessionId(route.params.sessionId);
      setIsSessionActive(true);
    }
  }, [route.params?.startRoutine, route.params?.sessionId]);

  const handleStartRoutine = async () => {
    try {
      const response = await createWorkoutSession(workoutId);
      setSessionId(response.sessionId);
      setIsSessionActive(true);
    } catch (error) {
      console.error('Error starting workout session:', error);
    }
  };

  const handleFinishRoutine = async () => {
    try {
      if (sessionId) {
        await endWorkoutSession(sessionId, 'completed');
        setIsSessionActive(false);
        setTimer(0);
        setSessionId(null);
      }
    } catch (error) {
      console.error('Error finishing workout session:', error);
    }
  };

  const handleCancelSession = async () => {
    try {
      if (sessionId) {
        await endWorkoutSession(sessionId, 'discarded');
        setIsSessionActive(false);
        setTimer(0);
        setSessionId(null);
      }
    } catch (error) {
      console.error('Error canceling workout session:', error);
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60).toString().padStart(2, '0');
    const seconds = (time % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  const getLastSessionExerciseData = (exerciseId: string) => {
    if (!lastSessionData) return null;
    
    return lastSessionData.exerciseProgress.find(
      progress => progress.exerciseId === exerciseId
    );
  };

  const renderExerciseItem = ({ item }: { item: Exercise }) => {
    const lastExerciseData = getLastSessionExerciseData(item.id);
    
    return (
      <View style={styles.exerciseItem}>
        <Text style={styles.exerciseText}>{item.name}</Text>
        
        <View style={styles.columnTitles}>
          <Text style={styles.columnTitleText}>Set</Text>
          <Text style={styles.columnTitleText}>Weight</Text>
          <Text style={styles.columnTitleText}>Reps</Text>
        </View>
        
        {Array.from({ length: item.sets }).map((_, index) => {
          const prevSetData = lastExerciseData && lastExerciseData.sets[index];
          
          return (
            <View key={index} style={styles.setRow}>
              <Text style={styles.setColumn}>{`${index + 1}`}</Text>
              
              <View style={styles.valueColumn}>
                <Text style={styles.setColumn}>
                  {item.weight || (prevSetData ? prevSetData.weight : '--')}
                  {prevSetData && <Text style={styles.lastSessionValue}> (Last: {prevSetData.weight})</Text>}
                </Text>
              </View>
              
              <View style={styles.valueColumn}>
                <Text style={styles.setColumn}>
                  {item.reps || (prevSetData ? prevSetData.reps : '--')}
                  {prevSetData && <Text style={styles.lastSessionValue}> (Last: {prevSetData.reps})</Text>}
                </Text>
              </View>
            </View>
          );
        })}
        
        {item.timerEnabled && item.restTimer && (
          <View style={styles.restTimerInfo}>
            <MaterialCommunityIcons name="timer-outline" size={16} color={COLORS.text.secondary} />
            <Text style={styles.restTimerText}>
              Rest time: {item.restTimer} seconds between sets
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!workout || !workout.exercises || workout.exercises.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        
        <View style={styles.container}>
          <Text style={styles.title}>{workout?.name || 'Workout'}</Text>
          
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons name="dumbbell-off" size={50} color={COLORS.text.secondary} />
            <Text style={styles.errorText}>No exercises found for this workout.</Text>
            <Text style={styles.errorSubText}>
              We found a preview but no exercise details. This might be a data sync issue.
            </Text>
            <TouchableOpacity 
              style={styles.addExercisesButton}
              onPress={() => navigation.navigate('WorkoutEdit', { workoutId: workoutId })}
            >
              <Text style={styles.addExercisesButtonText}>Edit Workout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (isSessionActive && sessionId) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
        <TouchableOpacity style={styles.backButton} onPress={() => {
          Alert.alert(
            'Cancel Session',
            'Your session will be canceled. Are you sure you want to exit?',
            [
              { text: 'No', style: 'cancel' },
              { 
                text: 'Yes', 
                onPress: () => {
                  handleCancelSession();
                  navigation.goBack();
                } 
              }
            ]
          );
        }}>
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        
        <WorkoutSession
          workoutId={workoutId}
          sessionId={sessionId}
          onComplete={() => {
            setIsSessionActive(false);
            setSessionId(null);
            Alert.alert(
              'Workout Complete',
              'Great job! Your workout has been recorded.',
              [{ text: 'OK', onPress: () => navigation.navigate('WorkoutMain') }]
            );
          }}
          onCancel={() => {
            handleCancelSession();
            setIsSessionActive(false);
            setSessionId(null);
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor={COLORS.background} barStyle="dark-content" />
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Icon name="arrow-left" size={24} color={COLORS.primary} />
      </TouchableOpacity>
      <View style={styles.container}>
        <Text style={styles.title}>{workout.name}</Text>
        
        {lastSessionData && (
          <View style={styles.lastSessionInfo}>
            <MaterialCommunityIcons name="history" size={16} color={COLORS.text.secondary} />
            <Text style={styles.lastSessionText}>
              Last completed: {new Date(lastSessionData.endTime).toLocaleDateString()}
            </Text>
          </View>
        )}
        
        <TouchableOpacity
          style={styles.startRoutineButton}
          onPress={handleStartRoutine}
          disabled={isSessionActive}
        >
          <MaterialCommunityIcons name="play-circle-outline" size={20} color={COLORS.text.onPrimary} style={styles.icon} />
          <Text style={styles.startRoutineButtonText}>Start Routine</Text>
        </TouchableOpacity>
        
        <View style={styles.exercisesContainer}>
          {workout.exercises && workout.exercises.length > 0 ? (
            <FlatList
              data={workout.exercises}
              keyExtractor={(item) => item.id || item.name}
              renderItem={renderExerciseItem}
              contentContainerStyle={styles.flatListContent}
            />
          ) : (
            <View style={styles.errorContainer}>
              <MaterialCommunityIcons name="dumbbell-off" size={50} color={COLORS.text.secondary} />
              <Text style={styles.errorText}>No exercises found for this workout.</Text>
              <TouchableOpacity 
                style={styles.addExercisesButton}
                onPress={() => navigation.navigate('WorkoutEdit', { workoutId: workoutId })}
              >
                <Text style={styles.addExercisesButtonText}>Add Exercises</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
      
      {isSessionActive && (
        <View style={styles.bottomBar}>
          <Text style={styles.timerText}>{`Time: ${formatTime(timer)}`}</Text>
          <TouchableOpacity style={styles.finishButton} onPress={handleFinishRoutine}>
            <Text style={styles.finishButtonText}>Finish Routine</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  fullScreen: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.background,
  },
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
  container: {
    flex: 1,
    padding: SPACING.l,
    paddingTop: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  errorText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.error,
    textAlign: 'center',
    marginTop: SPACING.l,
  },
  errorSubText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginTop: SPACING.s,
    marginBottom: SPACING.m,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    marginBottom: SPACING.m,
  },
  exercisesContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.background,
  },
  flatListContent: { 
    paddingBottom: SPACING.xl,
  },
  exerciseItem: {
    ...COMPONENTS.card,
    marginBottom: SPACING.m,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  exerciseText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
    marginBottom: SPACING.m,
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.m,
    marginTop: SPACING.xs,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
  },
  setColumn: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
    flex: 1,
    textAlign: 'center',
  },
  startRoutineButton: {
    ...COMPONENTS.primaryButton,
    marginBottom: SPACING.l,
  },
  startRoutineButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  icon: {
    marginRight: SPACING.xs,
  },
  columnTitles: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.s,
    marginBottom: SPACING.s,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.s,
  },
  columnTitleText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    flex: 1,
    textAlign: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0, 
    right: 0,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.l,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 5,
  },
  timerText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.onPrimary,
  },
  finishButton: {
    backgroundColor: COLORS.background,
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.l,
    borderRadius: 12,
  },
  finishButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
  },
  lastSessionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.m,
    borderRadius: 8,
    marginBottom: SPACING.m,
  },
  lastSessionText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    marginLeft: SPACING.s,
    fontStyle: 'italic',
  },
  valueColumn: {
    flex: 1,
  },
  lastSessionValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.tertiary,
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    marginTop: SPACING.xl,
  },
  addExercisesButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 10,
    marginTop: SPACING.l,
  },
  addExercisesButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  restTimerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.m,
    paddingTop: SPACING.s,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  restTimerText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
    marginLeft: SPACING.xs,
    fontStyle: 'italic',
  },
});

export default WorkoutDetail;