import React, { useState } from 'react';
import { 
  SafeAreaView, 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  ScrollView, 
  KeyboardAvoidingView, 
  Platform,
  ActivityIndicator 
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { auth } from '../firebaseConfig';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { setAuthToken } from '../apiService';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../styles/StyleSystem';

function SignUpScreen({ navigation }: { navigation: any }) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [date, setDate] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Handle date input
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
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }
    
    if (!username.trim() || !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      Alert.alert('Error', 'Please enter a valid username (3-20 characters, only letters, numbers, and underscores)');
      return;
    }

    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }
    
    if (!password.trim()) {
      Alert.alert('Error', 'Please enter a password');
      return;
    }
    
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
        // Construct a date string in ISO format
        const formattedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        const parsedDate = new Date(formattedDate);
        if (!isNaN(parsedDate.valueOf())) {
          isoDate = parsedDate.toISOString();
        } else {
          console.error('Invalid date after parsing:', formattedDate);
        }
      }
    }
  
    // Prepare payload
    const payload = {
      email,
      password,
      displayName: name,
      username: username,
      dateOfBirth: isoDate,
    };
    
    setIsLoading(true);
    
    try {
      const response = await fetch('https://lify-app-production.up.railway.app/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
  
      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Registration failed');
        } else {
          const errorText = await response.text();
          throw new Error(`Registration failed with status ${response.status}`);
        }
      }
      
      const data = await response.json();
      
      // Sign in the user after registration
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Get token for API calls
      const token = await user.getIdToken();
      setAuthToken(token);
      
      // Navigate to ProfileSetup screen instead of Main
      navigation.navigate('ProfileSetup', { isFirstSetup: true });
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert('Registration Error', error.message);
      } else {
        Alert.alert('Registration Error', 'An unknown error occurred');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <SafeAreaView style={styles.safeArea}>
          <LinearGradient
            colors={[COLORS.primaryLight, COLORS.background]}
            style={styles.gradientBackground}
          />
          
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Login')}>
            <View style={styles.iconContainer}>
              <Icon name="arrow-left" size={20} color={COLORS.primary} />
            </View>
          </TouchableOpacity>
          
          <View style={styles.formContainer}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>Create Account</Text>
              <Text style={styles.formSubtitle}>Sign up to start your fitness journey</Text>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons name="account" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Your Name"
                  placeholderTextColor={COLORS.text.tertiary}
                />
              </View>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Username</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons name="at" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={username}
                  onChangeText={setUsername}
                  placeholder="Choose a username"
                  placeholderTextColor={COLORS.text.tertiary}
                  autoCapitalize="none"
                />
              </View>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Date of Birth (MM/DD/YYYY)</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons name="calendar" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={date}
                  onChangeText={handleDateChange}
                  placeholder="MM/DD/YYYY"
                  placeholderTextColor={COLORS.text.tertiary}
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons name="email" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="your.email@example.com"
                  placeholderTextColor={COLORS.text.tertiary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons name="lock" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Create a strong password"
                  placeholderTextColor={COLORS.text.tertiary}
                  secureTextEntry
                />
              </View>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Confirm Password</Text>
              <View style={styles.inputContainer}>
                <MaterialCommunityIcons name="lock-check" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Confirm your password"
                  placeholderTextColor={COLORS.text.tertiary}
                  secureTextEntry
                />
              </View>
            </View>
            
            <TouchableOpacity
              style={[styles.signupButton, isLoading && styles.buttonDisabled]}
              onPress={handleSignUp}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.text.onPrimary} size="small" />
              ) : (
                <>
                  <MaterialCommunityIcons name="account-plus" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
                  <Text style={styles.signupButtonText}>Create Account</Text>
                </>
              )}
            </TouchableOpacity>
            
            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Already have an account?</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gradientBackground: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: '30%',
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    zIndex: 10,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  formContainer: {
    flex: 1,
    marginTop: 120,
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xxl,
  },
  formHeader: {
    marginBottom: SPACING.xl,
  },
  formTitle: {
    ...TYPOGRAPHY.h1,
    marginBottom: SPACING.xs,
  },
  formSubtitle: {
    ...TYPOGRAPHY.body2,
  },
  inputGroup: {
    marginBottom: SPACING.m,
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
    color: COLORS.text.secondary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: SPACING.m,
  },
  inputIcon: {
    marginRight: SPACING.m,
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: 16,
    color: COLORS.text.primary,
  },
  signupButton: {
    ...COMPONENTS.primaryButton,
    height: 56,
    marginTop: SPACING.l,
    marginBottom: SPACING.l,
    backgroundColor: COLORS.success,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  signupButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  buttonIcon: {
    marginRight: SPACING.xs,
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    ...TYPOGRAPHY.body2,
    marginRight: SPACING.xs,
  },
  loginLink: {
    ...TYPOGRAPHY.body2,
    color: COLORS.primary,
    fontWeight: 'bold',
  },
});

export default SignUpScreen;
