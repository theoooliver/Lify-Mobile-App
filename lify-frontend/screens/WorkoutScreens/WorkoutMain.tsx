import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import FontAwesome from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getWorkouts, deleteWorkout, createWorkoutSession, duplicateWorkout } from '../../apiService';
import { auth } from '../../firebaseConfig';
import WorkoutCard from '../../components/WorkoutCard';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';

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
  const [optionsModalVisible, setOptionsModalVisible] = useState(false); // Add state for modal visibility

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

  const handleDuplicateWorkout = async (workoutId: string) => {
    try {
      console.log('Duplicating workout with ID:', workoutId);

      const baseUrl = 'https://lify-app-production.up.railway.app';
      const url = `${baseUrl}/api/workouts/${workoutId}/duplicate`;
      console.log('Sending duplicate request to:', url);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await auth.currentUser?.getIdToken()}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response from server:', errorText);
        throw new Error(`Failed to duplicate workout: ${response.statusText}`);
      }

      const duplicatedWorkout = await response.json();
      console.log('Duplicated workout:', duplicatedWorkout);

      // Extract exercise preview directly from duplication response
      const initialExerciseNames = (duplicatedWorkout.exercisePreview ?? [])
        .map((exercise: any) => exercise.name)
        .join(', ');
      
      const initialPreview = 
        initialExerciseNames.length > 50
          ? `${initialExerciseNames.slice(0, 47)}...`
          : initialExerciseNames || 'No exercises available';
      
      // Add the duplicated workout to the state
      setWorkouts((prevWorkouts) => [duplicatedWorkout, ...prevWorkouts]);
      
      // Set the preview immediately from the duplication response
      setExercisePreviews((prev) => ({ 
        ...prev, 
        [duplicatedWorkout.id]: initialPreview 
      }));
      
      console.log(`Set preview for ${duplicatedWorkout.id} to: ${initialPreview}`);
      
      // No need for additional fetches - the duplication response has all we need
    } catch (error) {
      if (error instanceof Error) {
        console.error('Error duplicating workout:', error.message);
      } else {
        console.error('Error duplicating workout:', error);
      }
      Alert.alert('Error', 'Failed to duplicate the workout. Please check your network connection and try again.');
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

  const closeOptionsModal = () => {
    console.log('Closing options modal...');
    setOptionsModalVisible(false); // Ensure the state is updated
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerContainer}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.navigate('Main')}
          >
            <Icon name="arrow-left" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Workouts</Text>
          <View style={styles.headerPlaceholder} />
        </View>
      </View>
      
      <View style={styles.container}>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={() => navigation.navigate('WorkoutCreation')}
          >
            <MaterialCommunityIcons name="clipboard-text-outline" size={20} color={COLORS.text.onPrimary} style={styles.icon} />
            <Text style={styles.buttonText}>New Routine</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.exploreButton} onPress={toggleSearch}>
            <FontAwesome name="search" size={20} color={COLORS.text.onPrimary} style={styles.icon} />
            <Text style={styles.buttonText}>Explore</Text>
          </TouchableOpacity>
        </View>
        
        {isSearchVisible && (
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search workouts..."
              placeholderTextColor={COLORS.text.secondary}
              value={searchQuery}
              onChangeText={handleSearch}
            />
          </View>
        )}
        
        <View style={styles.workoutListContainer}>
          {filteredWorkouts.length > 0 ? (
            <FlatList
              data={filteredWorkouts}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <WorkoutCard
                  name={item.name}
                  preview={exercisePreviews[item.id] || 'Loading...'}
                  onPress={() => handleWorkoutPress(item.id, item.exercises)}
                  onDelete={() => handleDeleteWorkout(item.id)}
                  onStartRoutine={() => handleStartRoutine(item.id)}
                  onDuplicate={() => handleDuplicateWorkout(item.id)}
                />
              )}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ 
                paddingBottom: 50,
                flexGrow: 1,
              }}
              showsVerticalScrollIndicator={false}
              scrollEnabled={true}
            />
          ) : (
            <View style={styles.emptyStateContainer}>
              <MaterialCommunityIcons name="dumbbell" size={60} color={COLORS.text.secondary} />
              <Text style={styles.noWorkoutsText}>No workouts found</Text>
              <Text style={styles.noWorkoutsSubtext}>Create your first workout routine</Text>
            </View>
          )}
        </View>
      </View>
      
      {optionsModalVisible && (
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Options</Text>
            <TouchableOpacity onPress={closeOptionsModal}>
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerContainer: {
    backgroundColor: COLORS.primary,
    paddingTop: 60,
    paddingBottom: SPACING.m,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.l,
  },
  headerTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text.onPrimary,
    textAlign: 'center',
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  backButton: {
    padding: SPACING.s,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerPlaceholder: {
    width: 40, // Same width as the back button for balance
  },
  container: {
    flex: 1,
    padding: SPACING.l,
    backgroundColor: COLORS.background,
    marginTop: SPACING.m,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.l,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.m,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  exploreButton: {
    backgroundColor: COLORS.primary,
    padding: SPACING.m,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  buttonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
    marginLeft: SPACING.xs,
    fontWeight: 'bold',
  },
  icon: {
    marginRight: SPACING.xs,
  },
  searchContainer: {
    marginBottom: SPACING.l,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 10,
    padding: SPACING.xs,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  searchInput: {
    width: '100%',
    padding: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
  },
  workoutListContainer: {
    flex: 1,
    marginTop: SPACING.s,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  noWorkoutsText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.secondary,
    marginTop: SPACING.l,
    marginBottom: SPACING.s,
    textAlign: 'center',
  },
  noWorkoutsSubtext: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.secondary,
    textAlign: 'center',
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
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 12,
    padding: SPACING.l,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    marginBottom: SPACING.l,
  },
  modalButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  // Keep any other necessary styles from the original component
});

export default WorkoutMain;