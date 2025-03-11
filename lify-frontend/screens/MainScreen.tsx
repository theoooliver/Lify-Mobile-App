import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, View, ScrollView, Image, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Modal } from 'react-native';
import { auth } from '../firebaseConfig'; // Adjust the path accordingly
import { onAuthStateChanged, signOut } from 'firebase/auth';
import Icon from 'react-native-vector-icons/FontAwesome'; // Import the FontAwesome icon set
import { useFocusEffect } from '@react-navigation/native';

function MainScreen({ navigation }: { navigation: any }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    // Listen for authentication state changes
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    // Clean up the listener on unmount
    return unsubscribe;
  }, []);

  useFocusEffect(
    useCallback(() => {
      const refreshUser = async () => {
        if (auth.currentUser) {
          await auth.currentUser.reload();
          const updatedUser = auth.currentUser;
          setUser(updatedUser);
        }
      };
      refreshUser();
    }, [])
  );

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setModalVisible(false);
      navigation.replace('Login');
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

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
        <TouchableOpacity style={styles.profileButton} onPress={() => setModalVisible(true)}>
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
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/f6682259-c51d-44f7-a635-3afa6ed5fc3d" }}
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
              source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/7396fb24-acdf-4b03-81e8-6d55cad6582e" }}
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
      </View>

      {/* Modal for displaying user information */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>User Information</Text>
            {user ? (
              <>
                <Text style={styles.modalText} numberOfLines={1} ellipsizeMode="tail">User ID: {user.uid}</Text>
                <Text style={styles.modalText}>Name: {user.displayName || 'User'}</Text>
                <Text style={styles.modalText}>Email: {user.email}</Text>
              </>
            ) : (
              <Text style={styles.modalText}>No user is logged in.</Text>
            )}
            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.closeButton} onPress={() => setModalVisible(false)}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                <Text style={styles.logoutButtonText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#3D8E33',
  },
  modalText: {
    fontSize: 18,
    marginBottom: 10,
    color: '#333',
    textAlign: 'left', // Align text to the left
    width: '100%', // Ensure the text takes the full width
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 20,
  },
  closeButton: {
    backgroundColor: '#3D8E33',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
    marginRight: 10,
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
  logoutButton: {
    backgroundColor: '#FF0000',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default MainScreen;