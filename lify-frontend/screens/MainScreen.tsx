// MainScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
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
    <View style={styles.container}>
      {user ? (
        <>
          <Text style={styles.infoText}>User ID: {user.uid}</Text>
          <Text style={styles.infoText}>Email: {user.email}</Text>
          {/* Add the button here */}
          <TouchableOpacity
            style={styles.button}
            onPress={() => navigation.navigate('Workouts')}
          >
            <Text style={styles.buttonText}>View Workouts</Text>
          </TouchableOpacity>
        </>
      ) : (
        <Text style={styles.infoText}>No user is logged in.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoText: {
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
});

export default MainScreen;
