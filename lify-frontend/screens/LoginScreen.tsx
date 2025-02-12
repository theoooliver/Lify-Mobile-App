// LoginScreen.tsx
import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  Image,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  View,
  Alert
} from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig'; // Adjust the path as necessary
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
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        <View style={styles.container}>
          <Image
            source={{ uri: "https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/5a711d0f-2b07-4b02-86fd-b36d3d5c1174" }}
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
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollViewContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 79,
    paddingBottom: 20,
  },
  container: {
    alignItems: 'center',
    width: '100%',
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
