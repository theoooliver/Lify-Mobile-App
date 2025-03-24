import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Button } from 'react-native';
import { getWorkout } from '../../apiService'; // Ensure we fetch all data directly from the backend
import Icon from 'react-native-vector-icons/AntDesign';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'; // Import MaterialCommunityIcons

interface Set {
  id: string;
  weight: number;
  reps: number;
}

interface Exercise {
  id: string;
  name: string;
  sets: number; // Updated to store the chosen number of sets
  reps: number; // Updated to store the chosen number of reps
  weight?: number; // Optional property to store the weight
}

const WorkoutDetail = ({ route, navigation }: { route: any, navigation: any }) => {
  const { workoutId } = route.params;
  const [workout, setWorkout] = useState<{ name: string, exercises: Exercise[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [orderedExerciseIds, setOrderedExerciseIds] = useState<string[]>([]); // New state for ordered exercise IDs

  const fetchWorkoutDetails = async () => {
    try {
      console.log('Fetching workout with ID:', workoutId);
      const workoutData = await getWorkout(workoutId); // Fetch all data directly from the backend
      setWorkout(workoutData); // Use the backend response as-is
      setOrderedExerciseIds(workoutData.exercises.map((exercise: Exercise) => exercise.id)); // Store the order of exercises
    } catch (error) {
      console.error('Error fetching workout details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkoutDetails();
  }, [workoutId]);

  const getOrderedExerciseIds = () => {
    return workout?.exercises.map((exercise) => exercise.id) || []; // Extract exercise IDs in the displayed order
  };

  useEffect(() => {
    navigation.setParams({ orderedExerciseIds: getOrderedExerciseIds() }); // Pass the order back to navigation params
  }, [workout]);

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

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Icon name="leftsquareo" size={35} color="#3D8E33" />
      </TouchableOpacity>
      <View style={styles.container}>
        <Text style={styles.title}>{workout.name}</Text>
        <TouchableOpacity style={styles.startRoutineButton} onPress={() => console.log('Start Routine pressed')}>
          <MaterialCommunityIcons name="clipboard-text-outline" size={20} color="#FFFFFF" style={styles.icon} />
          <Text style={styles.startRoutineButtonText}>Start Routine</Text>
        </TouchableOpacity>
        <FlatList
          data={workout.exercises}
          keyExtractor={(item) => item.id} // Ensure unique keys for exercises
          renderItem={({ item }) => (
            <View style={styles.exerciseItem}>
              <Text style={styles.exerciseText}>{item.name}</Text>
              <View style={styles.columnTitles}>
                <Text style={styles.columnTitleText}>Set</Text>
                <Text style={styles.columnTitleText}>Weight</Text>
                <Text style={styles.columnTitleText}>Reps</Text>
              </View>
              {Array.from({ length: item.sets }).map((_, index) => (
                <View key={index} style={styles.setRow}>
                  <Text style={styles.setColumn}>{`${index + 1}`}</Text>
                  <Text style={styles.setColumn}>{`${item.weight || '--'}`}</Text>
                  <Text style={styles.setColumn}>{` ${item.reps}`}</Text>
                </View>
              ))}
            </View>
          )}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1 }}
          style={{ flex: 1 }}
          nestedScrollEnabled={true} // Enable nested scrolling for Android
          ListEmptyComponent={<Text style={styles.errorText}>No exercises found.</Text>}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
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
    marginBottom: 10, // Added spacing below the exercise name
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
});

export default WorkoutDetail;