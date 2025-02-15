// MainScreen.tsx
import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, ScrollView, Image, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { auth } from '../firebaseConfig'; // Adjust the path accordingly
import { onAuthStateChanged } from 'firebase/auth';

function MainScreen({ navigation }: { navigation: any }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for authentication state changes
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    // Clean up the listener on unmount
    return unsubscribe;
  }, []);

  if (loading) {
    return <ActivityIndicator size="large" />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        <View style={styles.sectionContainer}>
          <View style={styles.section}>
            <Image
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/f6682259-c51d-44f7-a635-3afa6ed5fc3d" }}
              resizeMode="stretch"
              style={styles.image}
            />
            <Text style={styles.sectionText}>Workout</Text>
          </View>
          <View style={styles.section}>
            <Image
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/7396fb24-acdf-4b03-81e8-6d55cad6582e" }}
              resizeMode="stretch"
              style={styles.image}
            />
            <Text style={styles.sectionText}>Diet</Text>
          </View>
          <View style={styles.section}>
            <Image
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/ad2569f3-d8e7-4615-9c0e-6ab695063d2a" }}
              resizeMode="stretch"
              style={styles.image}
            />
            <View style={styles.line1}></View>
            <View style={styles.line2}></View>
            <View style={styles.line3}></View>
            <Text style={styles.sectionText}>Running</Text>
          </View>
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
    paddingTop: 108,
    paddingHorizontal: 34,
  },
  userInfoContainer: {
    backgroundColor: "#3D8E33",
    borderColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 5,
    paddingTop: 37,
    paddingBottom: 8,
    marginBottom: 27,
    alignItems: 'center',
  },
  infoText: {
    color: "#FFFFFF",
    fontSize: 18,
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#3D8E33',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 20,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionContainer: {
    backgroundColor: "#3D8E33",
    borderColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 5,
    paddingVertical: 17,
    paddingHorizontal: 103,
    marginBottom: 27,
  },
  section: {
    backgroundColor: "#3D8E33",
    borderColor: "#FFFFFF",
    borderRadius: 15,
    borderWidth: 5,
    paddingVertical: 17,
    paddingHorizontal: 103,
    marginBottom: 27,
    alignItems: 'center',
  },
  image: {
    height: 163,
  },
  sectionText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
  },
  line1: {
    position: "absolute",
    bottom: 65,
    left: -31,
    width: 68,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
  line2: {
    position: "absolute",
    bottom: 51,
    left: -22,
    width: 88,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
  line3: {
    position: "absolute",
    bottom: 37,
    left: -3,
    width: 88,
    height: 2,
    backgroundColor: "#FFFFFF",
  },
});

export default MainScreen;
