import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { getWorkout, getExercises } from '../../apiService'; // Adjust the path if necessary
import Icon from 'react-native-vector-icons/AntDesign'; // Import the AntDesign icon set

interface Exercise {
  id: string;
  name: string;
  exerciseId: string; // Add exerciseId field
  // Add more fields as needed
}

const WorkoutDetail = ({ route, navigation }: { route: any, navigation: any }) => {
  const { workoutId } = route.params;
  const [workout, setWorkout] = useState<{ name: string, exercises: Exercise[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [exerciseMap, setExerciseMap] = useState<{ [key: string]: string }>({});

  const fetchWorkout = async () => {
    try {
      console.log('Fetching workout with ID:', workoutId); // Debug log
      const data = await getWorkout(workoutId);
      console.log('Fetched workout data:', data); // Debug log

      // Fetch all exercises to map exercise IDs to names
      const exercises = await getExercises();
      const exerciseMap = exercises.reduce((map: { [key: string]: string }, exercise: { id: string, name: string }) => {
        map[exercise.id] = exercise.name;
        return map;
      }, {});

      setExerciseMap(exerciseMap);

      // Map exercise IDs to names
      const exercisesWithNames = data.exercises.map((exercise: Exercise) => ({
        ...exercise,
        name: exerciseMap[exercise.exerciseId] || exercise.exerciseId,
      }));

      setWorkout({ ...data, exercises: exercisesWithNames });
    } catch (error) {
      console.error('Error fetching workout details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkout();
  }, [workoutId]);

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

  console.log('Workout exercises:', workout.exercises); // Debug log

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Icon name="leftsquareo" size={35} color="#3D8E33" />
      </TouchableOpacity>
      <View style={styles.container}>
        <Text style={styles.title}>{workout.name}</Text>
        <FlatList
          data={workout.exercises}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.exerciseItem}>
              <Text style={styles.exerciseText}>{item.name}</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.errorText}>No exercises found.</Text>} // Handle empty list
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
    top: 70,
    left: 30,
    zIndex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
    position: 'absolute',
    top: 150,
    width: '100%',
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
    color: '#3D8E33',
    padding: 5,
  },
});

export default WorkoutDetail;