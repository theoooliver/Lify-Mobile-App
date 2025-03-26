import React, { useState } from 'react';
import { SafeAreaView, View, Image, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { setAuthToken } from '../apiService';

function LoginScreen({ navigation }: { navigation: any }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      // Sign in using Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Optionally retrieve the ID token if you need it for backend API calls
      const token = await user.getIdToken();
      setAuthToken(token);
      console.log('Login successful. Token:', token);
      
      // Navigate to the Main screen after a successful login
      navigation.navigate('Main');
    } catch (error: any) {
      console.error('Login error:', error);
      Alert.alert('Login Error', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Opening')}>
            <Icon name="arrow-left" size={30} color="#3D8E33" />
          </TouchableOpacity>
          <Image
            source={require('../assets/images/greenlify_logo.png')}
            resizeMode={"contain"}
            style={styles.image}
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
          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <Text style={styles.buttonText}>Log in</Text>
          </TouchableOpacity>
          <Text style={styles.centerText}>Don’t have an account?</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
            <Text style={styles.linkText}>Sign Up</Text>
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
  ViewContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 79,
    paddingBottom: 20,
  },
  container: {
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center', // Center content vertically
    flex: 1, // Ensure the container takes up the full height
  },
  backButton: {
    position: 'absolute',
    top: 40,
    left: 20,
  },
  image: {
    height: 340,
    width: '80%',
    marginBottom: 37,
    marginHorizontal: 6,
  },
  label: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 1,
    alignSelf: 'flex-start',
    marginLeft: 55,
  },
  inputBox: {
    height: 51,
    backgroundColor: "#FFFFFF",
    borderColor: "#3D8E33",
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 19,
    width: '80%',
    paddingHorizontal: 10,
  },
  button: {
    alignItems: "center",
    backgroundColor: "#3D8E33",
    borderColor: "#3D8E33",
    borderRadius: 33,
    borderWidth: 1,
    paddingVertical: 22,
    marginBottom: 9,
    width: '80%',
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
  },
  centerText: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },
  linkText: {
    color: "#3D8E33",
    fontSize: 15,
    fontWeight: "bold",
    textAlign: "center",
  },
});

export default LoginScreen;
