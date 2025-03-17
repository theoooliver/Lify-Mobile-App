import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, ScrollView, Image, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { auth } from '../firebaseConfig'; // Adjust the path accordingly
import { onAuthStateChanged, signOut } from 'firebase/auth';
import Icon from 'react-native-vector-icons/FontAwesome'; // Import the FontAwesome icon set
import { useFocusEffect } from '@react-navigation/native';

function MainScreen({ navigation }: { navigation: any }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for authentication state changes
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    // Clean up the listener on unmount
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ActivityIndicator size="large" color="#FFFFFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')}>
          <Icon name="user-circle-o" size={50} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      <View style={styles.contentContainer}>
        {/* Navigation Sections */}
        <View style={styles.sectionContainer}>
          <TouchableOpacity 
            style={styles.section} 
            onPress={() => navigation.navigate('WorkoutMain')}
          >
            <Image
              source={require('../assets/images/workout.png')}
              resizeMode="contain"
              style={styles.image}
            />
            <Text style={styles.sectionText}>Workout</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.section} 
            onPress={() => navigation.navigate('DietMain')}
          >
            <Image
              source={require('../assets/images/diet.png')}
              resizeMode="contain"
              style={styles.image}
            />
            <Text style={styles.sectionText}>Diet</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.section} 
            onPress={() => navigation.navigate('RunningMain')}
          >
            <Image
              source={require('../assets/images/running.png')}
              resizeMode="contain"
              style={styles.image}
            />
            <View style={styles.line1}></View>
            <View style={styles.line2}></View>
            <View style={styles.line3}></View>
            <Text style={styles.sectionText}>Running</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#3D8E33",
  },
  header: {
    position: 'relative',
    width: '100%',
    alignItems: 'flex-end',
    padding: 10,
  },
  profileButton: {
    zIndex: 1,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionContainer: {
    width: '90%',
    alignItems: 'center',
  },
  section: {
    backgroundColor: "#3D8E33",
    borderColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    padding: 10,
    width: '100%',
    height: 200
  },
  image: {
    height: 150,
    width: '100%',
  },
  sectionText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 10,
  },
  line1: {
    position: "absolute",
    bottom: 100,
    left: 65,
    width: 45,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
  line2: {
    position: "absolute",
    bottom: 85,
    left: 85,
    width: 55,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
  line3: {
    position: "absolute",
    bottom: 70,
    left: 105,
    width: 65,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
});

export default MainScreen;