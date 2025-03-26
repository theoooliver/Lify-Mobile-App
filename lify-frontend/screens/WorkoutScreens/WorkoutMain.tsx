import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Modal, TextInput, ScrollView, Alert, Platform } from 'react-native';
import { getWorkouts, getExercises, createWorkout, deleteWorkout, getWorkoutDetail, createWorkoutSession, duplicateWorkout } from '../../apiService'; // Adjust the path if necessary
import { auth } from '../../firebaseConfig'; // Import Firebase auth
import Icon from 'react-native-vector-icons/AntDesign'; // Import the AntDesign icon set
import FontAwesome from 'react-native-vector-icons/FontAwesome'; // Import the FontAwesome icon set
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'; // Import the MaterialCommunityIcons icon set\
import Entypo from 'react-native-vector-icons/Entypo'; // Import the Entypo icon set
import WorkoutCard from '../../components/WorkoutCard'; // Import the WorkoutCard component
import { useFocusEffect } from '@react-navigation/native'; // Import useFocusEffect

interface Workout {
  id: string;
  name: string;
  createdAt: string;
  exercises: string[];
  exercisePreview?: { name: string }[]; // Add this property to match the usage
  // Add more fields as needed
}

interface Exercise {
  id: string;
  name: string;
  // Add more fields as needed
}

const WorkoutMain = ({ navigation }: { navigation: any }) => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [exercisePreviews, setExercisePreviews] = useState<{ [key: string]: string }>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredWorkouts, setFilteredWorkouts] = useState<Workout[]>([]);
  const [isSearchVisible, setIsSearchVisible] = useState(false);

  const fetchWorkouts = async () => {
    try {
      const data = await getWorkouts(); // Fetch workouts with exercise previews from the backend
      console.log('Fetched workouts:', data); // Debug log for fetched workouts
      setWorkouts(data); // Directly set the workouts as they already include exercise previews
    } catch (error) {
      console.error('Error fetching workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadExercisePreviews = async () => {
    try {
      const previews: { [key: string]: string } = {};
      workouts.forEach((workout) => {
        const exerciseNames = (workout.exercisePreview ?? [])
          .map((exercise: any) => exercise.name)
          .join(', ');
        previews[workout.id] =
          exerciseNames.length > 50 ? `${exerciseNames.slice(0, 47)}...` : exerciseNames || 'No exercises available';
      });

      console.log('Exercise previews:', previews); // Debug log for exercise previews
      setExercisePreviews(previews); // Update state with fetched previews
    } catch (error) {
      console.error('Error loading exercise previews:', error);
    }
  };

  useEffect(() => {
    if (workouts.length > 0) {
      loadExercisePreviews();
    }
  }, [workouts]);

  useFocusEffect(
    React.useCallback(() => {
      fetchWorkouts(); // Fetch workouts whenever the screen is focused
    }, [])
  );

  const handleDeleteWorkout = async (workoutId: string) => {
    try {
      await deleteWorkout(workoutId);
      setWorkouts((prevWorkouts) => prevWorkouts.filter((workout) => workout.id !== workoutId));
    } catch (error) {
      console.error('Error deleting workout:', error);
    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      const user = auth.currentUser;
      if (!user) {
        navigation.replace('Login');
      } else {
        fetchWorkouts();
      }
    };

    checkAuth();
  }, [navigation]);

  const handleWorkoutPress = (workoutId: string, orderedExerciseIds: string[]) => {
    navigation.navigate('WorkoutDetail', { workoutId, orderedExerciseIds });
  };

  const handleStartRoutine = async (workoutId: string) => {
    try {
      const response = await createWorkoutSession(workoutId); // Create a new workout session
      navigation.navigate('WorkoutDetail', { workoutId, startRoutine: true, sessionId: response.sessionId }); // Pass sessionId
    } catch (error) {
      console.error('Error starting workout session:', error);
      Alert.alert('Error', 'Failed to start the workout session. Please try again.');
    }
  };

  const handleDuplicateWorkout = async (workout: Workout) => {
    try {
      const newWorkout = await duplicateWorkout(workout.id); // Call the backend API
      setWorkouts((prevWorkouts) => [...prevWorkouts, newWorkout]); // Add the new workout to the list
    } catch (error) {
      console.error('Error duplicating workout:', error);
      Alert.alert('Error', 'Failed to duplicate the workout. Please try again.');
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim() === '') {
      setFilteredWorkouts(workouts);
    } else {
      const filtered = workouts.filter((workout) =>
        workout.name.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredWorkouts(filtered);
    }
  };

  const toggleSearch = () => {
    setIsSearchVisible((prev) => !prev);
    if (isSearchVisible) {
      setSearchQuery(''); // Clear search query when hiding the search input
    }
  };

  useEffect(() => {
    setFilteredWorkouts(workouts); // Initialize filtered workouts with all workouts
  }, [workouts]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3D8E33" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Main')}>
        <Icon name="leftsquareo" size={35} color="#3D8E33" />
      </TouchableOpacity>
      <View style={styles.container}>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('WorkoutCreation')} // Navigate to the new screen
          >
            <MaterialCommunityIcons name="clipboard-text-outline" size={20} color="#FFFFFF" style={styles.icon} />
            <Text style={styles.createButtonText}>New Routine</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.exploreButton} onPress={toggleSearch}>
            <FontAwesome name="search" size={20} color="#FFFFFF" style={styles.icon} />
            <Text style={styles.exploreButtonText}>Explore</Text>
          </TouchableOpacity>
          <Entypo name="dots-three-horizontal" size={20} color="#FFFFFF" style={styles.icon} />
        </View>
        {isSearchVisible && (
          <TextInput
            style={styles.searchInput}
            placeholder="Search workouts..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={handleSearch}
          />
        )}
        {filteredWorkouts.length > 0 ? (
          <FlatList
            data={filteredWorkouts}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <WorkoutCard
                name={item.name}
                preview={exercisePreviews[item.id] || 'Loading...'} // Ensure preview is a string
                onPress={() => handleWorkoutPress(item.id, item.exercises)} // Pass ordered exercises
                onDelete={() => Alert.alert(
                  'Delete Workout',
                  'Are you sure you want to delete this workout?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', onPress: () => handleDeleteWorkout(item.id) },
                  ],
                  { cancelable: true }
                )}
                onStartRoutine={() => handleStartRoutine(item.id)} // Pass the handleStartRoutine function
                onDuplicate={() => handleDuplicateWorkout(item)} // Add duplicate functionality
              />
            )}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1 }}
            style={{ flex: 1 }}
            nestedScrollEnabled={true} // Enable nested scrolling for Android
          />
        ) : (
          <Text style={styles.noWorkoutsText}>No workouts found.</Text>
        )}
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
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  createButton: {
    backgroundColor: '#3D8E33',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
    flexDirection: 'row',
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  exploreButton: {
    backgroundColor: '#3D8E33',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
  },
  exploreButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  icon: {
    marginRight: 5,
  },
  workoutCardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deleteButton: {
    padding: 10,
  },
  itemContainer: {
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
  },
  itemTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  noWorkoutsText: {
    textAlign: 'center',
    fontSize: 16,
    marginTop: 20,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    padding: 10,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#3D8E33',
    borderRadius: 10,
    color: '#3D8E33',
    backgroundColor: '#FFFFFF',
  },
  dropdownButton: {
    width: '100%',
    padding: 10,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#3D8E33',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  dropdownButtonText: {
    color: '#3D8E33',
    fontSize: 16,
  },
  exerciseList: {
    width: '100%',
    maxHeight: 200,
  },
  exerciseItem: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 10,
  },
  selectedExerciseItem: {
    backgroundColor: '#3D8E33',
  },
  exerciseItemText: {
    color: '#3D8E33',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 20,
  },
  modalButton: {
    backgroundColor: '#3D8E33',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
    marginRight: 10,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
  searchInput: {
    width: '100%',
    padding: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3D8E33',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    color: '#3D8E33',
  },
});

export default WorkoutMain;