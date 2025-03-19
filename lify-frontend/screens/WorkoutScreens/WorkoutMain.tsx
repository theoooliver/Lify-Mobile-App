import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity, Modal, TextInput, ScrollView, Alert, Platform } from 'react-native';
import { getWorkouts, getExercises, createWorkout, deleteWorkout } from '../../apiService'; // Adjust the path if necessary
import { auth } from '../../firebaseConfig'; // Import Firebase auth
import Icon from 'react-native-vector-icons/AntDesign'; // Import the AntDesign icon set
import FontAwesome from 'react-native-vector-icons/FontAwesome'; // Import the FontAwesome icon set
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'; // Import the MaterialCommunityIcons icon set
import WorkoutCard from '../../components/WorkoutCard'; // Import the WorkoutCard component

interface Workout {
  id: string;
  name: string;
  createdAt: string;
  exercises: string[];
  // Add more fields as needed
}

interface Exercise {
  id: string;
  name: string;
  // Add more fields as needed
}

const WorkoutMain = ({ navigation }: { navigation: any }) => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [exerciseDropdownVisible, setExerciseDropdownVisible] = useState(false);

  const fetchWorkouts = async () => {
    try {
      const data = await getWorkouts();
      setWorkouts(data);
    } catch (error) {
      console.error('Error fetching workouts:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchExercises = async () => {
    try {
      const data = await getExercises();
      setExercises(data);
    } catch (error) {
      console.error('Error fetching exercises:', error);
    }
  };

  const handleCreateRoutine = async () => {
    try {
      // Map selected exercise IDs to their full objects
      const selectedExerciseObjects = selectedExercises
        .map((exerciseId) => exercises.find((exercise) => exercise.id === exerciseId))
        .filter((exercise): exercise is Exercise => !!exercise); // Filter out undefined values

      // Ensure all selected exercises are valid
      if (selectedExerciseObjects.length !== selectedExercises.length) {
        Alert.alert('Error', 'One or more selected exercises are invalid.');
        return;
      }

      // Send full exercise objects to the backend
      const newWorkout = await createWorkout({
        name: newRoutineName,
        exercises: selectedExerciseObjects, // Send full exercise objects
      });

      setWorkouts((prevWorkouts) => [...prevWorkouts, newWorkout]);
      setModalVisible(false);
      setNewRoutineName('');
      setSelectedExercises([]);
    } catch (error) {
      console.error('Error creating routine:', error);
      Alert.alert('Error', 'Failed to create routine. Please try again.');
    }
  };

  const handleSelectExercise = (exerciseId: string) => {
    setSelectedExercises((prevSelected) =>
      prevSelected.includes(exerciseId)
        ? prevSelected.filter((id) => id !== exerciseId)
        : [...prevSelected, exerciseId]
    );
  };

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
        fetchExercises();
      }
    };

    checkAuth();
  }, [navigation]);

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
          <TouchableOpacity style={styles.createButton} onPress={() => setModalVisible(true)}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={20} color="#FFFFFF" style={styles.icon} />
            <Text style={styles.createButtonText}>New Routine</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.exploreButton} onPress={() => console.log('Explore')}>
            <FontAwesome name="search" size={20} color="#FFFFFF" style={styles.icon} />
            <Text style={styles.exploreButtonText}>Explore</Text>
          </TouchableOpacity>
        </View>
        {workouts.length > 0 ? (
          <FlatList
            data={workouts}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <WorkoutCard
                name={item.name}
                onPress={() => navigation.navigate('WorkoutDetail', { workoutId: item.id })}
                onDelete={() => Alert.alert(
                  'Delete Workout',
                  'Are you sure you want to delete this workout?',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', onPress: () => handleDeleteWorkout(item.id) },
                  ],
                  { cancelable: true }
                )}
              />
            )}
            scrollEnabled={true}
            contentContainerStyle={{
              flexGrow: 1,
              ...(Platform.OS === 'web' ? { overflowY: 'scroll' } : {}),
            }}
          />
        ) : (
          <Text style={styles.noWorkoutsText}>No workouts found.</Text>
        )}
      </View>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Routine</Text>
            <TextInput
              style={styles.input}
              value={newRoutineName}
              onChangeText={setNewRoutineName}
              placeholder="Routine Name"
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => setExerciseDropdownVisible(!exerciseDropdownVisible)}
            >
              <Text style={styles.dropdownButtonText}>Select Exercises</Text>
            </TouchableOpacity>
            {exerciseDropdownVisible && (
              <ScrollView style={styles.exerciseList}>
                {exercises.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.exerciseItem,
                      selectedExercises.includes(item.id) && styles.selectedExerciseItem,
                    ]}
                    onPress={() => handleSelectExercise(item.id)}
                  >
                    <Text style={styles.exerciseItemText}>{item.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            <View style={styles.modalButtonContainer}>
              <TouchableOpacity style={styles.modalButton} onPress={handleCreateRoutine}>
                <Text style={styles.modalButtonText}>Create</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalButton} onPress={() => setModalVisible(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
});

export default WorkoutMain;
