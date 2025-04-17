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
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Slider from '@react-native-community/slider';
import { auth } from '../firebaseConfig';
import { getFirestore, doc, setDoc, updateDoc, getDoc } from 'firebase/firestore';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../styles/StyleSystem';

const firestore = getFirestore();

// Define the type for the navigation and route props
type RootStackParamList = {
  ProfileSetup: { isFirstSetup?: boolean } | undefined;
  Main: undefined;
  // Add other screens as needed
};

type ProfileSetupScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'ProfileSetup'>;
type ProfileSetupScreenRouteProp = RouteProp<RootStackParamList, 'ProfileSetup'>;

type Props = {
  navigation: ProfileSetupScreenNavigationProp;
  route: ProfileSetupScreenRouteProp;
};

function ProfileSetupScreen({ navigation, route }: Props) {
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [exerciseFrequency, setExerciseFrequency] = useState(3);
  const [exerciseDuration, setExerciseDuration] = useState(30);
  const [gender, setGender] = useState<string | null>(null);
  const [genderLocked, setGenderLocked] = useState(false); // Add state to track if gender is locked
  const [isLoading, setIsLoading] = useState(false);
  // Handle the case where route.params might be undefined
  const [isFirstSetup] = useState(route.params?.isFirstSetup ?? true);

  // Calculate activity level based on exercise frequency and duration
  const calculateActivityLevel = (): number => {
    const weeklyMinutes = exerciseFrequency * exerciseDuration;
    if (weeklyMinutes < 90) {
      return 1.4; // Sedentary: Less than 90 minutes per week
    } else if (weeklyMinutes >= 90 && weeklyMinutes < 210) {
      return 1.6; // Active: Between 90 and 210 minutes per week
    } else {
      return 1.8; // Very active: More than 210 minutes per week
    }
  };

  // Helper function to get activity level description
  const getActivityLevelDescription = (level: number): string => {
    switch(level) {
      case 1.4:
        return 'Sedentary';
      case 1.6:
        return 'Active';
      case 1.8:
        return 'Very Active';
      default:
        return 'Undefined';
    }
  };

  // Fetch existing data if updating
  React.useEffect(() => {
    const fetchUserData = async () => {
      if (!isFirstSetup) {
        try {
          const user = auth.currentUser;
          if (user) {
            const userDocRef = doc(firestore, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists()) {
              const userData = userDoc.data();
              if (userData.height) setHeight(userData.height.toString());
              if (userData.weight) setWeight(userData.weight.toString());
              if (userData.exerciseFrequency) setExerciseFrequency(userData.exerciseFrequency);
              if (userData.exerciseDuration) setExerciseDuration(userData.exerciseDuration);
              
              // If gender is already set, lock it
              if (userData.gender) {
                setGender(userData.gender);
                setGenderLocked(true); // Lock gender editing
              }
            }
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      }
    };
    
    fetchUserData();
  }, [isFirstSetup]);

  const handleSaveProfile = async () => {
    if (!height.trim()) {
      Alert.alert('Error', 'Please enter your height');
      return;
    }
    
    if (!weight.trim()) {
      Alert.alert('Error', 'Please enter your weight');
      return;
    }
    
    // Only require gender selection if it's the first setup
    if (isFirstSetup && !gender) {
      Alert.alert('Error', 'Please select your gender');
      return;
    }

    setIsLoading(true);
    
    try {
      const user = auth.currentUser;
      
      if (!user) {
        throw new Error('User not authenticated');
      }
      
      const userDocRef = doc(firestore, 'users', user.uid);
      
      // Calculate the activity level based on exercise habits
      const activityLevel = calculateActivityLevel();

      // Check if the document exists first
      const docSnap = await getDoc(userDocRef);
      
      if (docSnap.exists()) {
        // Update existing document - don't update gender
        const updateData = {
          height: parseFloat(height),
          weight: parseFloat(weight),
          exerciseFrequency: exerciseFrequency,
          exerciseDuration: exerciseDuration,
          activityLevel: activityLevel,
          profileSetupCompleted: true
        };
        
        // Only add gender during first setup
        if (isFirstSetup && gender) {
          // @ts-ignore (TypeScript might complain about adding to the object)
          updateData.gender = gender;
        }
        
        await updateDoc(userDocRef, updateData);
      } else {
        // Create new document
        await setDoc(userDocRef, {
          height: parseFloat(height),
          weight: parseFloat(weight),
          exerciseFrequency: exerciseFrequency,
          exerciseDuration: exerciseDuration,
          activityLevel: activityLevel,
          gender: gender, // Always include gender for new profiles
          profileSetupCompleted: true,
          email: user.email,
          displayName: user.displayName,
          uid: user.uid
        });
      }
      
      Alert.alert(
        'Profile Updated',
        'Your fitness profile has been set up successfully!',
        [
          {
            text: 'Continue',
            onPress: () => navigation.navigate('Main')
          }
        ]
      );
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate current activity level for display
  const currentActivityLevel = calculateActivityLevel();
  const activityLevelDescription = getActivityLevelDescription(currentActivityLevel);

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
            colors={[COLORS.primaryDark, COLORS.primary]}
            style={styles.header}
          >
            <Text style={styles.headerTitle}>
              {isFirstSetup ? 'Complete Your Profile' : 'Update Fitness Info'}
            </Text>
          </LinearGradient>
          
          <View style={styles.formContainer}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>Your Fitness Profile</Text>
              <Text style={styles.formSubtitle}>
                Please provide some information about yourself so we can customize your experience
              </Text>
            </View>
            
            <View style={styles.card}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Height (cm)</Text>
                <View style={styles.inputContainer}>
                  <MaterialCommunityIcons name="human-male-height" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={height}
                    onChangeText={setHeight}
                    placeholder="Enter your height in cm"
                    placeholderTextColor={COLORS.text.tertiary}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Weight (kg)</Text>
                <View style={styles.inputContainer}>
                  <MaterialCommunityIcons name="weight-kilogram" size={20} color={COLORS.text.secondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={weight}
                    onChangeText={setWeight}
                    placeholder="Enter your weight in kg"
                    placeholderTextColor={COLORS.text.tertiary}
                    keyboardType="numeric"
                  />
                </View>
              </View>
              
              {/* Only show gender selection on first setup */}
              {isFirstSetup && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Gender</Text>
                  <View style={styles.genderSelection}>
                    <TouchableOpacity
                      style={[
                        styles.genderOption,
                        gender === 'male' && styles.genderOptionSelected
                      ]}
                      onPress={() => setGender('male')}
                    >
                      <MaterialCommunityIcons
                        name="gender-male"
                        size={24}
                        color={gender === 'male' ? COLORS.text.onPrimary : COLORS.primary}
                      />
                      <Text style={[
                        styles.genderText,
                        gender === 'male' && styles.genderTextSelected
                      ]}>Male</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity
                      style={[
                        styles.genderOption,
                        gender === 'female' && styles.genderOptionSelected
                      ]}
                      onPress={() => setGender('female')}
                    >
                      <MaterialCommunityIcons
                        name="gender-female"
                        size={24}
                        color={gender === 'female' ? COLORS.text.onPrimary : COLORS.primary}
                      />
                      <Text style={[
                        styles.genderText,
                        gender === 'female' && styles.genderTextSelected
                      ]}>Female</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
            
            <View style={styles.card}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>How many times do you exercise per week?</Text>
                <Text style={styles.sliderValue}>{exerciseFrequency} times per week</Text>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={7}
                  step={1}
                  value={exerciseFrequency}
                  onValueChange={(value: number) => setExerciseFrequency(value)}
                  minimumTrackTintColor={COLORS.primary}
                  maximumTrackTintColor={COLORS.border}
                  thumbTintColor={COLORS.primary}
                />
                <View style={styles.sliderLabels}>
                  <Text style={styles.sliderLabelText}>0</Text>
                  <Text style={styles.sliderLabelText}>7</Text>
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Average duration of exercise (minutes)</Text>
                <Text style={styles.sliderValue}>{exerciseDuration} minutes</Text>
                <Slider
                  style={styles.slider}
                  minimumValue={0}
                  maximumValue={120}
                  step={5}
                  value={exerciseDuration}
                  onValueChange={(value: number) => setExerciseDuration(value)}
                  minimumTrackTintColor={COLORS.primary}
                  maximumTrackTintColor={COLORS.border}
                  thumbTintColor={COLORS.primary}
                />
                <View style={styles.sliderLabels}>
                  <Text style={styles.sliderLabelText}>0</Text>
                  <Text style={styles.sliderLabelText}>120</Text>
                </View>
              </View>

              <View style={styles.activityLevelContainer}>
                <Text style={styles.inputLabel}>Your Activity Level</Text>
                <View style={styles.activityLevelBadge}>
                  <Text style={styles.activityLevelText}>{activityLevelDescription}</Text>
                </View>
                <Text style={styles.activityLevelDescription}>
                  {activityLevelDescription === 'Sedentary' && 'Little to no exercise'}
                  {activityLevelDescription === 'Active' && 'Regular exercise 3-5 times a week'}
                  {activityLevelDescription === 'Very Active' && 'Daily exercise or intense training'}
                </Text>
              </View>
            </View>
            
            <TouchableOpacity
              style={[styles.saveButton, isLoading && styles.buttonDisabled]}
              onPress={handleSaveProfile}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.text.onPrimary} size="small" />
              ) : (
                <>
                  <MaterialCommunityIcons name="check" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
                  <Text style={styles.saveButtonText}>
                    {isFirstSetup ? "Let's Get Started" : "Save Changes"}
                  </Text>
                </>
              )}
            </TouchableOpacity>
            
            {!isFirstSetup && (
              <TouchableOpacity
                style={styles.skipButton}
                onPress={() => navigation.goBack()}
                disabled={isLoading}
              >
                <Text style={styles.skipButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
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
  header: {
    padding: SPACING.l,
    paddingTop: 60,
    alignItems: 'center',
    paddingBottom: SPACING.xl,
  },
  headerTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text.onPrimary,
    marginBottom: 0,
  },
  formContainer: {
    flex: 1,
    marginTop: SPACING.m,
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xxl,
  },
  formHeader: {
    marginBottom: SPACING.l,
  },
  formTitle: {
    ...TYPOGRAPHY.h2,
    marginBottom: SPACING.xs,
  },
  formSubtitle: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
  },
  card: {
    ...COMPONENTS.card,
    marginBottom: SPACING.l,
  },
  inputGroup: {
    marginBottom: SPACING.l,
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: 'bold',
    marginBottom: SPACING.s,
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
  slider: {
    width: '100%',
    height: 40,
  },
  sliderValue: {
    ...TYPOGRAPHY.body1,
    textAlign: 'center',
    marginBottom: SPACING.s,
    color: COLORS.primary,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -SPACING.xs,
  },
  sliderLabelText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
  },
  activityLevelContainer: {
    alignItems: 'center',
    marginTop: SPACING.m,
    paddingTop: SPACING.m,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  activityLevelBadge: {
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginVertical: SPACING.s,
  },
  activityLevelText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  activityLevelDescription: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    color: COLORS.text.secondary,
    marginTop: SPACING.xs,
  },
  saveButton: {
    ...COMPONENTS.primaryButton,
    height: 56,
    marginBottom: SPACING.m,
    backgroundColor: COLORS.success,
  },
  saveButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  buttonIcon: {
    marginRight: SPACING.xs,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  skipButton: {
    paddingVertical: SPACING.m,
    alignItems: 'center',
  },
  skipButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.secondary,
  },
  genderSelection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.s,
  },
  genderOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.m,
    marginHorizontal: SPACING.xs,
  },
  genderOptionSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  genderOptionLocked: {
    opacity: 0.5,
    borderColor: '#ccc',
  },
  genderText: {
    ...TYPOGRAPHY.body1,
    color: COLORS.text.primary,
    marginLeft: SPACING.s,
  },
  genderTextSelected: {
    color: COLORS.text.onPrimary,
  },
  genderTextLocked: {
    color: '#aaa',
  },
  lockedText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: COLORS.text.tertiary,
  },
});

export default ProfileSetupScreen;
