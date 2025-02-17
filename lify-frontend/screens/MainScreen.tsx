// MainScreen.tsx
import React, { useEffect, useState } from 'react';
import { 
  SafeAreaView, 
  View, 
  ScrollView, 
  Image, 
  Text, 
  StyleSheet, 
  ActivityIndicator, 
  TouchableOpacity 
} from 'react-native';
import { auth } from '../firebaseConfig'; // Adjust the path accordingly
import { onAuthStateChanged } from 'firebase/auth';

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
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        {/* Header Section: Display user info */}
        <View style={styles.userInfoContainer}>
          {user ? (
            <>
              <Text style={styles.infoText}>User ID: {user.uid}</Text>
              <Text style={styles.infoText}>Email: {user.email}</Text>
            </>
          ) : (
            <Text style={styles.infoText}>No user is logged in.</Text>
          )}
        </View>

        {/* Navigation Sections */}
        <View style={styles.sectionContainer}>
          <TouchableOpacity 
            style={styles.section} 
            onPress={() => navigation.navigate('Workout')}
          >
            <Image
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/f6682259-c51d-44f7-a635-3afa6ed5fc3d" }}
              resizeMode="contain"
              style={styles.image}
            />
            <Text style={styles.sectionText}>Workout</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.section} 
            onPress={() => navigation.navigate('Diet')}
          >
            <Image
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/7396fb24-acdf-4b03-81e8-6d55cad6582e" }}
              resizeMode="contain"
              style={styles.image}
            />
            <Text style={styles.sectionText}>Diet</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.section} 
            onPress={() => navigation.navigate('Running')}
          >
            <Image
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/ad2569f3-d8e7-4615-9c0e-6ab695063d2a" }}
              resizeMode="contain"
              style={styles.image}
            />
            <View style={styles.line1}></View>
            <View style={styles.line2}></View>
            <View style={styles.line3}></View>
            <Text style={styles.sectionText}>Running</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#3D8E33",
  },
  scrollViewContent: {
    flexGrow: 1,
    backgroundColor: "#3D8E33",
    paddingTop: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  userInfoContainer: {
    backgroundColor: "#3D8E33",
    paddingVertical: 15,
    marginBottom: 20,
    alignItems: 'center',
    borderBottomColor: "#FFFFFF",
    borderBottomWidth: 2,
    width: '100%',
  },
  infoText: {
    color: "#FFFFFF",
    fontSize: 16,
    marginVertical: 2,
  },
  sectionContainer: {
    width: '100%',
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
  },
  image: {
    height: 163,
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
    bottom: 65,
    left: 65,
    width: 45,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
  line2: {
    position: "absolute",
    bottom: 51,
    left: 85,
    width: 55,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
  line3: {
    position: "absolute",
    bottom: 37,
    left: 105,
    width: 65,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
});

export default MainScreen;
