import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import { getExercises, createWorkout } from '../../apiService';

interface Exercise {
  id: string;
  name: string;
}

interface SelectedExercise {
  id: string;
  name: string;
  sets: string; // User-defined sets
  reps: string; // User-defined reps
}

const WorkoutCreation = ({ navigation }: { navigation: any }) => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [newRoutineName, setNewRoutineName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<SelectedExercise[]>([]);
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
      if (!newRoutineName.trim()) {
        Alert.alert('Error', 'Please provide a routine name.');
        return;
      }

      if (selectedExercises.length === 0) {
        Alert.alert('Error', 'Please select at least one exercise.');
        return;
      }

      const exercisesWithSetsAndReps = selectedExercises.map((exercise) => ({
        id: exercise.id,
        name: exercise.name,
        sets: Number(exercise.sets),
        reps: Number(exercise.reps),
      }));

      await createWorkout({
        name: newRoutineName,
        exercises: exercisesWithSetsAndReps,
      });

      navigation.navigate('WorkoutMain'); // Navigate back to WorkoutMain
    } catch (error) {
      console.error('Error creating routine:', error);
      Alert.alert('Error', 'Failed to create routine. Please try again.');
    }
  };

  const handleSelectExercise = (exercise: Exercise) => {
    const alreadySelected = selectedExercises.find((e) => e.id === exercise.id);

    if (alreadySelected) {
      setSelectedExercises((prev) => prev.filter((e) => e.id !== exercise.id));
    } else {
      setSelectedExercises((prev) => [
        ...prev,
        { id: exercise.id, name: exercise.name, sets: '', reps: '' },
      ]);
    }
  };

  const handleSetRepsAndSets = (id: string, field: 'sets' | 'reps', value: string) => {
    setSelectedExercises((prev) =>
      prev.map((exercise) =>
        exercise.id === id ? { ...exercise, [field]: value } : exercise
      )
    );
  };

  useEffect(() => {
    fetchExercises();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Icon name="arrow-left" size={30} color="#3D8E33" />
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
                  selectedExercises.some((e) => e.id === item.id) && styles.selectedExerciseItem,
                ]}
                onPress={() => handleSelectExercise(item)}
              >
                <Text style={styles.exerciseItemText}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        <ScrollView style={styles.selectedExercisesList}>
          {selectedExercises.map((exercise) => (
            <View key={exercise.id} style={styles.selectedExerciseContainer}>
              <Text style={styles.selectedExerciseName}>{exercise.name}</Text>
              <TextInput
                style={styles.input}
                value={exercise.sets}
                onChangeText={(value) => handleSetRepsAndSets(exercise.id, 'sets', value)}
                placeholder="Number of Sets"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />
              <TextInput
                style={styles.input}
                value={exercise.reps}
                onChangeText={(value) => handleSetRepsAndSets(exercise.id, 'reps', value)}
                placeholder="Number of Reps"
                placeholderTextColor="#999"
                keyboardType="numeric"
              />
            </View>
          ))}
        </ScrollView>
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
  selectedExercisesList: {
    marginVertical: 10,
  },
  selectedExerciseContainer: {
    marginBottom: 15,
  },
  selectedExerciseName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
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
