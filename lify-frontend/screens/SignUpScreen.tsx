import React, { useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/FontAwesome'; // Import the FontAwesome icon set
import { auth } from '../firebaseConfig'; // Import Firebase auth
import { signInWithEmailAndPassword } from 'firebase/auth'; // Import signInWithEmailAndPassword
import { setAuthToken } from '../apiService'; // Import setAuthToken

function SignUpScreen({ navigation }: { navigation: any }) {
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [registrationSuccess, setRegistrationSuccess] = useState(false);

  // Handle date input: allow only numbers, limit to 8 digits, and format as MM/DD/YYYY
  const handleDateChange = (text: string) => {
    // Remove non-numeric characters
    const cleaned = ('' + text).replace(/\D/g, '');
    // Limit input to 8 characters (MMDDYYYY)
    const limited = cleaned.slice(0, 8);
    // Format as MM/DD/YYYY
    const match = limited.match(/^(\d{0,2})(\d{0,2})(\d{0,4})$/);
    if (match) {
      const formattedDate = [match[1], match[2], match[3]].filter(Boolean).join('/');
      setDate(formattedDate);
    } else {
      setDate(limited);
    }
  };

  const handleSignUp = async () => {
    console.log('Signup button pressed');
    // Validate passwords
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    // Convert "MM/DD/YYYY" into "YYYY-MM-DD"
    let isoDate = null;
    if (date) {
      const parts = date.split('/');
      if (parts.length === 3) {
        const [month, day, year] = parts;
        // Construct a date string in ISO format (without time zone conversion issues)
        const formattedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        const parsedDate = new Date(formattedDate);
        if (!isNaN(parsedDate.valueOf())) {
          isoDate = parsedDate.toISOString();
        } else {
          console.error('Invalid date after parsing:', formattedDate);
        }
      }
    }
  
    // Log payload before sending
    const payload = {
      email,
      password,
      displayName: name,
      dateOfBirth: isoDate,
    };
    console.log('Payload:', payload);
  
    try {
      const response = await fetch('https://lify-app-production.up.railway.app/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      console.log('Fetch response:', response);
  
      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          console.error('Server responded with error:', errorData);
          throw new Error(errorData.error || 'Registration failed');
        } else {
          const errorText = await response.text();
          console.error('Server responded with non-JSON error:', errorText);
          if (response.status === 404) {
            throw new Error(
              'Registration failed: The server could not find the requested endpoint. Please check if the API URL is correct.'
            );
          } else {
            throw new Error(`Registration failed with status ${response.status}`);
          }
        }
      }
      
      const data = await response.json();
      console.log('Registration successful:', data);
      setRegistrationSuccess(true);

      // Sign in the user immediately after successful registration
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Optionally retrieve the ID token if you need it for backend API calls
      const token = await user.getIdToken();
      setAuthToken(token);
      console.log('Login successful. Token:', token);

      // Navigate directly to the Main screen
      navigation.navigate('Main');
    } catch (error) {
      console.error('Registration error caught:', error);
      if (error instanceof Error) {
        Alert.alert('Registration Error', error.message);
      } else {
        Alert.alert('Registration Error', 'An unknown error occurred');
      }
    }
  };

  // Otherwise, show the sign-up form.
  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Login')}>
        <Icon name="arrow-left" size={30} color="#3D8E33" />
      </TouchableOpacity>
      <View style={styles.ViewContent}>
        <Text style={styles.title}>Welcome to Lify</Text>
        <Text style={styles.label}>Please, enter your information:</Text>
        <Text> </Text>
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your name"
          value={name}
          onChangeText={setName}
        />
        <Text style={styles.label}>Date of Birth</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="MM/DD/YYYY"
          value={date}
          onChangeText={handleDateChange}
          keyboardType="numeric"
          maxLength={10}
        />
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Text style={styles.label}>Confirm Password</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Confirm your password"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />
        <TouchableOpacity style={styles.button} onPress={handleSignUp}>
          <Text style={styles.buttonText}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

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
  ViewContent: {
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
    paddingTop: 100, // Increase padding to center content more vertically
    alignItems: 'center',
  },
  title: {
    color: "#3D8E33",
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
  },
  label: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 1,
    marginLeft: 37,
    alignSelf: 'flex-start',
  },
  inputBox: {
    height: 51,
    backgroundColor: "#FFFFFF",
    borderColor: "#3D8E33",
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 14,
    width: '85%',
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  button: {
    alignItems: "center",
    backgroundColor: "#3D8E33",
    borderColor: "#3D8E33",
    borderRadius: 33,
    borderWidth: 1,
    paddingVertical: 22,
    marginHorizontal: 40,
    marginBottom: 85,
    width: '85%',
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
  },
  confirmationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
  },
  confirmationText: {
    fontSize: 20,
    color: '#3D8E33',
    textAlign: 'center',
    marginBottom: 20,
  },
});

export default SignUpScreen;
