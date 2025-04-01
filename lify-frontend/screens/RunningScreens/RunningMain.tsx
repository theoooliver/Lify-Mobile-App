import React, { useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import { axios } from '../../apiService'; // Adjust path as needed
import { auth } from '../../firebaseConfig';

const RunningMain = ({ navigation }: { navigation: any }) => {
  const [distance, setDistance] = useState('');
  const [duration, setDuration] = useState('');
  const [route, setRoute] = useState(''); // Expecting a JSON string (array of coordinates)

  const handleAddRun = async () => {
    if (!distance || !duration || !route) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      const token = await auth.currentUser?.getIdToken();
      // Convert the route string to JSON
      const parsedRoute = JSON.parse(route);
      const response = await axios.post(
        'https://lify-app-production.up.railway.app/api/run-google/add-run',
        { distance, duration, route: parsedRoute },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      Alert.alert('Success', 'Run added successfully');
      setDistance('');
      setDuration('');
      setRoute('');
    } catch (error) {
      console.error('Error adding run:', error);
      Alert.alert('Error', 'Failed to add run');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Main')}>
        <Icon name="arrow-left" size={30} color="#3D8E33" />
      </TouchableOpacity>
      <View style={styles.container}>
        <Text style={styles.title}>Running Section</Text>

        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('RunningMap')}>
          <Text style={styles.buttonText}>Open Map</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('RunningHistoryScreen')}>
          <Text style={styles.buttonText}>View History</Text>
        </TouchableOpacity>

        <Text style={styles.subtitle}>Add a Run</Text>
        <TextInput
          style={styles.input}
          placeholder="Distance (km)"
          value={distance}
          onChangeText={setDistance}
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          placeholder="Duration (minutes)"
          value={duration}
          onChangeText={setDuration}
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          placeholder='Route (JSON: [{"latitude": 40.7128, "longitude": -74.0060}, ...])'
          value={route}
          onChangeText={setRoute}
        />
        <TouchableOpacity style={styles.addButton} onPress={handleAddRun}>
          <Text style={styles.buttonText}>Add Run</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    position: 'absolute',
    top: 70,
    left: 30,
    zIndex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 30,
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#3D8E33',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  addButton: {
    backgroundColor: '#3D8E33',
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 5,
    padding: 10,
    width: '100%',
    marginBottom: 15,
  },
});

export default RunningMain;
