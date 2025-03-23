import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { getExercises, createWorkout } from '../../apiService';
import Icon from 'react-native-vector-icons/AntDesign';

interface Exercise {
  id: string;
  name: string;
}

const WorkoutCreation = ({ navigation }: { navigation: any }) => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [newRoutineSets, setNewRoutineSets] = useState('');
  const [newRoutineReps, setNewRoutineReps] = useState('');
  const [exerciseDropdownVisible, setExerciseDropdownVisible] = useState(false);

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
      const selectedExerciseObjects = selectedExercises
        .map((exerciseId) => exercises.find((exercise) => exercise.id === exerciseId))
        .filter((exercise): exercise is Exercise => !!exercise);

      if (selectedExerciseObjects.length !== selectedExercises.length) {
        Alert.alert('Error', 'One or more selected exercises are invalid.');
        return;
      }

      const exercisesWithSetsAndReps = selectedExerciseObjects.map((exercise) => ({
        ...exercise,
        sets: Number(newRoutineSets),
        reps: Number(newRoutineReps),
      }));

      await createWorkout({
        name: newRoutineName,
        exercises: exercisesWithSetsAndReps,
      });

      Alert.alert('Success', 'Workout created successfully!');
      navigation.goBack();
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

  useEffect(() => {
    fetchExercises();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Icon name="leftsquareo" size={35} color="#3D8E33" />
      </TouchableOpacity>
      <View style={styles.container}>
        <Text style={styles.title}>Create New Routine</Text>
        <TextInput
          style={styles.input}
          value={newRoutineName}
          onChangeText={setNewRoutineName}
          placeholder="Routine Name"
          placeholderTextColor="#999"
        />
        <TextInput
          style={styles.input}
          value={newRoutineSets}
          onChangeText={setNewRoutineSets}
          placeholder="Number of Sets"
          placeholderTextColor="#999"
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          value={newRoutineReps}
          onChangeText={setNewRoutineReps}
          placeholder="Number of Reps"
          placeholderTextColor="#999"
          keyboardType="numeric"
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
        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.createButton} onPress={handleCreateRoutine}>
            <Text style={styles.createButtonText}>Create</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  backButton: {
    margin: 10,
    alignSelf: 'flex-start',
  },
  container: {
    flex: 1,
    padding: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 10,
    marginVertical: 10,
  },
  dropdownButton: {
    backgroundColor: '#3D8E33',
    padding: 10,
    borderRadius: 5,
    marginVertical: 10,
  },
  dropdownButtonText: {
    color: '#fff',
    textAlign: 'center',
  },
  exerciseList: {
    maxHeight: 200,
    marginVertical: 10,
  },
  exerciseItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  selectedExerciseItem: {
    backgroundColor: '#d3f9d8',
  },
  exerciseItemText: {
    fontSize: 16,
  },
  buttonContainer: {
    marginTop: 20,
  },
  createButton: {
    backgroundColor: '#3D8E33',
    padding: 15,
    borderRadius: 5,
  },
  createButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
  },
});

export default WorkoutCreation;
