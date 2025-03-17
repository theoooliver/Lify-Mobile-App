import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { auth } from '../firebaseConfig'; // Adjust the path accordingly
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { signOut, updateProfile, updatePassword } from 'firebase/auth';
import Icon from 'react-native-vector-icons/FontAwesome'; // Import the FontAwesome icon set

const firestore = getFirestore(); // Initialize Firestore

function ProfileScreen({ navigation }: { navigation: any }) {
  const user = auth.currentUser;
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (user) {
        try {
          const userDocRef = doc(firestore, 'users', user.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            const userData = userDoc.data();
            const dob = userData?.dateOfBirth || '';
            setDateOfBirth(formatDate(dob));
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
        }
      }
    };

    fetchUserProfile();
  }, [user]);

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Invalid Date'; // Handle empty or undefined date strings
    const date = new Date(dateString); // Create a Date object from the date string
    const month = String(date.getUTCMonth() + 1).padStart(2, '0'); // Get the month and pad to two digits
    const day = String(date.getUTCDate()).padStart(2, '0'); // Get the day and pad to two digits
    const year = date.getUTCFullYear(); // Get the full year
    return `${month}/${day}/${year}`; // Return the date in MM/DD/YYYY format
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigation.replace('Login');
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  const handleUpdateProfile = async () => {
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    try {
      if (user) {
        await updateProfile(user, { displayName });
        if (password) {
          await updatePassword(user, password);
        }
      }
      console.log('Profile updated:', { displayName, password });
      setIsEditing(false);
    } catch (error) {
      console.error('Profile update failed', error);
    }
  };

  const handleDiscardChanges = () => {
    setDisplayName(user?.displayName || '');
    setPassword('');
    setConfirmPassword('');
    setIsEditing(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={30} color="#3D8E33" />
        </TouchableOpacity>
      </View>
      <View style={styles.contentContainer}>
        <Text style={styles.title}>User Information</Text>
        {user ? (
          <>
            {isEditing ? (
              <>
                <TextInput
                  style={styles.input}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Name"
                  placeholderTextColor="#999"
                />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="New Password"
                  placeholderTextColor="#999"
                  secureTextEntry
                />
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Confirm Password"
                  placeholderTextColor="#999"
                  secureTextEntry
                />
                <View style={styles.buttonContainer}>
                  <TouchableOpacity style={styles.saveButton} onPress={handleUpdateProfile}>
                    <Text style={styles.saveButtonText}>Save</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.discardButton} onPress={handleDiscardChanges}>
                    <Text style={styles.discardButtonText}>Discard</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.text}>Name: {user.displayName || 'User'}</Text>
                <Text style={styles.text}>Email: {user.email}</Text>
                <Text style={styles.text}>Date of Birth: {dateOfBirth}</Text>
                <View style={styles.buttonContainer}>
                  <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
                    <Text style={styles.editButtonText}>Edit Profile</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <Text style={styles.logoutButtonText}>Logout</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </>
        ) : (
          <Text style={styles.text}>No user is logged in.</Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  header: {
    position: 'relative',
    width: '100%',
    alignItems: 'flex-start',
    padding: 10,
  },
  backButton: {
    zIndex: 1,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#3D8E33',
  },
  text: {
    fontSize: 18,
    marginBottom: 10,
    color: '#3D8E33',
    textAlign: 'left', // Align text to the left
    width: '100%', // Ensure the text takes the full width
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
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 20,
  },
  editButton: {
    backgroundColor: '#3D8E33',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
    marginRight: 10,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: '#3D8E33',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
    marginRight: 10,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
  },
  discardButton: {
    backgroundColor: '#FF0000',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
  },
  discardButtonText: {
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

export default ProfileScreen;

