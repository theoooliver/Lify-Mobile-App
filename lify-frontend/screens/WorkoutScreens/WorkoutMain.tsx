import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, FlatList, ActivityIndicator, StyleSheet, TouchableOpacity } from 'react-native';
import { getWorkouts } from '../../apiService'; // Adjust the path if necessary
import Icon from 'react-native-vector-icons/AntDesign'; // Import the AntDesign icon set
import FontAwesome from 'react-native-vector-icons/FontAwesome'; // Import the FontAwesome icon set
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons'; // Import the MaterialCommunityIcons icon set
import WorkoutCard from '../../components/WorkoutCard'; // Import the WorkoutCard component

interface Workout {
  id: string;
  name: string;
  createdAt: string;
  // Add more fields as needed
}

const WorkoutMain = ({ navigation }: { navigation: any }) => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);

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

  const handleCreateRoutine = () => {
    // Logic to create a new routine
    console.log('Create new routine');
  };

  useEffect(() => {
    fetchWorkouts();
  }, []);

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
          <TouchableOpacity style={styles.createButton} onPress={handleCreateRoutine}>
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
              <WorkoutCard name={item.name} onPress={() => console.log(`Selected ${item.name}`)} />
            )}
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
});

export default WorkoutMain;
