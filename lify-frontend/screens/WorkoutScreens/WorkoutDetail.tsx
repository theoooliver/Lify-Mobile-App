import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getWorkout, createWorkoutSession, endWorkoutSession, getLastCompletedSession } from '../../apiService';
import WorkoutSession from '../../components/WorkoutSession';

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

  const fetchWorkoutDetails = async () => {
    try {
      console.log('Fetching workout with ID:', workoutId);
      const workoutData = await getWorkout(workoutId);
      setWorkout(workoutData);
      setOrderedExerciseIds(workoutData.exercises.map((exercise: Exercise) => exercise.id));
      
      await fetchLastSessionData();
    } catch (error) {
      console.error('Error fetching workout details:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLastSessionData = async () => {
    try {
      setLoadingLastSession(true);
      console.log('Attempting to fetch last session data for workout:', workoutId);
      const lastSession = await getLastCompletedSession(workoutId);
      
      // Only set data if we got something back
      if (lastSession) {
        console.log('Successfully retrieved last session data:', lastSession);
        setLastSessionData(lastSession);
      } else {
        console.log('No previous sessions found for this workout');
        setLastSessionData(null);
      }
    } catch (error) {
      console.error('Error fetching last session data:', error);
      setLastSessionData(null);
    } finally {
      setLoadingLastSession(false);
    }
  };

  useEffect(() => {
    fetchWorkoutDetails();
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

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3D8E33" />
      </View>
    );
  }

  if (!workout) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Workout not found.</Text>
      </View>
    );
  }

  if (workout.exercises.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>No exercises found.</Text>
      </View>
    );
  }

  if (isSessionActive && sessionId) {
    return (
      <SafeAreaView style={styles.safeArea}>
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
          <Icon name="arrow-left" size={30} color="#3D8E33" />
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
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Icon name="arrow-left" size={30} color="#3D8E33" />
      </TouchableOpacity>
      <View style={[styles.container, { paddingBottom: 0 }]}>
        <Text style={styles.title}>{workout.name}</Text>
        
        {lastSessionData && (
          <View style={styles.lastSessionInfo}>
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
          <MaterialCommunityIcons name="clipboard-text-outline" size={20} color="#FFFFFF" style={styles.icon} />
          <Text style={styles.startRoutineButtonText}>Start Routine</Text>
        </TouchableOpacity>
        
        <View style={{ flex: 1, backgroundColor: '#fff' }}>
          {workout.exercises.length > 0 ? (
            <FlatList
              data={workout.exercises}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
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
                  </View>
                );
              }}
              style={{
                flex: 1,
                marginBottom: isSessionActive ? 60 : -50,
                backgroundColor: '#fff',
              }}
              contentContainerStyle={{ 
                paddingBottom: 30,
                flexGrow: 1,
              }}
              showsVerticalScrollIndicator={false}
              scrollEnabled={true}
              keyboardShouldPersistTaps="handled"
              removeClippedSubviews={false}
            />
          ) : (
            <Text style={styles.errorText}>No exercises found.</Text>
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
    backgroundColor: "#FFFFFF",
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    position: 'absolute',
    top: 80, 
    left: 20, 
    zIndex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 80, 
    paddingBottom: 0,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    color: 'red',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#3D8E33',
  },
  flatList: {
    flex: 1,
    width: '100%',
    backgroundColor: '#fff',
  },
  exerciseItem: {
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  exerciseText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32', 
    padding: 5,
    marginBottom: 10,
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    marginTop: 5,
    backgroundColor: '#e8f5e9',
    borderRadius: 5,
  },
  setColumn: {
    fontSize: 16,
    color: '#3D8E33',
    flex: 1,
    textAlign: 'center',
  },
  startRoutineButton: {
    backgroundColor: '#3D8E33',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 20,
  },
  startRoutineButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  icon: {
    marginRight: 5,
  },
  columnTitles: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginBottom: 5,
  },
  columnTitleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3D8E33',
    flex: 1,
    textAlign: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0, 
    right: 0,
    backgroundColor: '#3D8E33',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 21,
  },
  timerText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 17,
    left: 20,
    bottom: 7,
  },
  finishButton: {
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 5,
    right: 20,
    bottom: 7,
  },
  finishButtonText: {
    color: '#3D8E33',
    fontSize: 16,
    fontWeight: 'bold',
  },
  lastSessionInfo: {
    backgroundColor: '#f5f5f5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  lastSessionText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  valueColumn: {
    flex: 1,
  },
  lastSessionValue: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
});

export default WorkoutDetail;