import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { auth } from '../firebaseConfig';
import { getFirestore, doc, getDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { signOut, updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../styles/StyleSystem';

const firestore = getFirestore();

function ProfileScreen({ navigation }: { navigation: any }) {
  const user = auth.currentUser;
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [originalDateOfBirth, setOriginalDateOfBirth] = useState<string>('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [activityLevel, setActivityLevel] = useState<number | null>(null);
  const [gender, setGender] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  const getActivityLevelDescription = (level: number | null): string => {
    if (level === null) return 'Not set';
    
    switch(level) {
      case 1.4:
        return 'Sedentary';
      case 1.6:
        return 'Active';
      case 1.8:
        return 'Very Active';
      default:
        return 'Not set';
    }
  };

  const calculateAge = (dobString: string): number | null => {
    if (!dobString) return null;
    
    try {
      const dob = new Date(dobString);
      if (isNaN(dob.getTime())) return null;
      
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const monthDiff = today.getMonth() - dob.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
        age--;
      }
      
      return age;
    } catch (error) {
      console.error('Error calculating age:', error);
      return null;
    }
  };

  const calculateBMR = (): number | null => {
    if (!gender || !weight || !height) return null;
    
    const age = calculateAge(originalDateOfBirth);
    if (!age) return null;
    
    const weightNum = parseFloat(weight);
    const heightNum = parseFloat(height);
    
    if (isNaN(weightNum) || isNaN(heightNum)) return null;
    
    let result = 0;
    if (gender === 'male') {
      result = 88.362 + (13.397 * weightNum) + (4.799 * heightNum) - (5.677 * age);
    } else if (gender === 'female') {
      result = 447.593 + (9.247 * weightNum) + (3.098 * heightNum) - (4.330 * age);
    }
    
    return result;
  };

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
            setOriginalDateOfBirth(dob);
            
            setUsername(userData?.usernameDisplay || userData?.username || '');
            setHeight(userData?.height ? userData.height.toString() : '');
            setWeight(userData?.weight ? userData.weight.toString() : '');
            setActivityLevel(userData?.activityLevel || null);
            setGender(userData?.gender || null);
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
        }
      }
    };

    fetchUserProfile();
  }, [user]);

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${month}/${day}/${year}`;
  };

  const handleLogout = async () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              setLoading(true);
              await signOut(auth);
              navigation.replace('Login');
            } catch (error) {
              console.error('Logout failed', error);
              Alert.alert('Error', 'Failed to log out');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleUpdateProfile = async () => {
    if (password && password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (username && !/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
      Alert.alert('Error', 'Username must be 3-20 characters and can only contain letters, numbers, and underscores');
      return;
    }

    try {
      setLoading(true);
      if (user) {
        if (displayName !== user.displayName) {
          await updateProfile(user, { displayName });
        }

        if (password && currentPassword) {
          try {
            const credential = EmailAuthProvider.credential(
              user.email || '',
              currentPassword
            );
            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, password);
          } catch (error) {
            console.error('Error updating password:', error);
            Alert.alert('Error', 'Failed to update password. Please check your current password.');
            setLoading(false);
            return;
          }
        }

        const userDocRef = doc(firestore, 'users', user.uid);
        const updateData: any = {};
        
        if (displayName !== user.displayName) {
          updateData.displayName = displayName;
        }
        
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const userData = userDoc.data();
          if (username && username !== userData.usernameDisplay) {
            const usersRef = collection(firestore, 'users');
            const q = query(usersRef, where('username', '==', username.toLowerCase()));
            const usernameSnapshot = await getDocs(q);
            
            if (!usernameSnapshot.empty && usernameSnapshot.docs[0].id !== user.uid) {
              Alert.alert('Error', 'This username is already taken');
              setLoading(false);
              return;
            }
            
            updateData.username = username.toLowerCase();
            updateData.usernameDisplay = username;
          }
        }
        
        if (Object.keys(updateData).length > 0) {
          await updateDoc(userDocRef, updateData);}

        Alert.alert('Success', 'Profile updated successfully');
        setIsEditing(false);
        setPassword('');
        setCurrentPassword('');
        setConfirmPassword('');
      }
    } catch (error) {
      console.error('Profile update failed', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleDiscardChanges = () => {
    setDisplayName(user?.displayName || '');
    setPassword('');
    setCurrentPassword('');
    setConfirmPassword('');
    setIsEditing(false);
  };

  const handleEditFitness = () => {
    navigation.navigate('ProfileSetup', { isFirstSetup: false });
  };

  const activityLevelDescription = getActivityLevelDescription(activityLevel);

  const getActivityLevelIcon = () => {
    if (!activityLevel) return "help-circle";
    
    switch(activityLevel) {
      case 1.4:
        return "seat-outline";
      case 1.6:
        return "walk";
      case 1.8:
        return "run-fast";
      default:
        return "help-circle";
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={[COLORS.primaryDark, COLORS.primary]}
        style={styles.header}
      >
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <View style={styles.iconContainer}>
            <Icon name="arrow-left" size={20} color={COLORS.text.onPrimary} />
          </View>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerRight} />
      </LinearGradient>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <View style={styles.contentContainer}>
            <View style={styles.avatarContainer}>
              <View style={styles.avatar}>
                <MaterialCommunityIcons name="account" size={60} color={COLORS.primary} />
              </View>
              {user && (
                <>
                  <Text style={styles.username}>{user.displayName || 'User'}</Text>
                  {username && <Text style={styles.usernameTag}>@{username}</Text>}
                </>
              )}
            </View>

            {isEditing ? (
              <View style={styles.editForm}>
                <Text style={styles.sectionTitle}>Edit Profile</Text>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Display Name</Text>
                  <View style={styles.inputContainer}>
                    <MaterialCommunityIcons name="account-edit" size={20} color={COLORS.text.secondary} />
                    <TextInput
                      style={styles.input}
                      value={displayName}
                      onChangeText={setDisplayName}
                      placeholder="Name"
                      placeholderTextColor={COLORS.text.tertiary}
                    />
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Username</Text>
                  <View style={styles.inputContainer}>
                    <MaterialCommunityIcons name="at" size={20} color={COLORS.text.secondary} />
                    <TextInput
                      style={styles.input}
                      value={username}
                      onChangeText={setUsername}
                      placeholder="Username"
                      placeholderTextColor={COLORS.text.tertiary}
                      autoCapitalize="none"
                      maxLength={20}
                    />
                  </View>
                  <Text style={styles.inputHelper}>Username must be 3-20 characters and can only contain letters, numbers, and underscores.</Text>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Current Password (required to change password)</Text>
                  <View style={styles.inputContainer}>
                    <MaterialCommunityIcons name="lock" size={20} color={COLORS.text.secondary} />
                    <TextInput
                      style={styles.input}
                      value={currentPassword}
                      onChangeText={setCurrentPassword}
                      placeholder="Current Password"
                      placeholderTextColor={COLORS.text.tertiary}
                      secureTextEntry
                    />
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>New Password</Text>
                  <View style={styles.inputContainer}>
                    <MaterialCommunityIcons name="lock-plus" size={20} color={COLORS.text.secondary} />
                    <TextInput
                      style={styles.input}
                      value={password}
                      onChangeText={setPassword}
                      placeholder="New Password"
                      placeholderTextColor={COLORS.text.tertiary}
                      secureTextEntry
                    />
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Confirm New Password</Text>
                  <View style={styles.inputContainer}>
                    <MaterialCommunityIcons name="lock-check" size={20} color={COLORS.text.secondary} />
                    <TextInput
                      style={styles.input}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Confirm Password"
                      placeholderTextColor={COLORS.text.tertiary}
                      secureTextEntry
                    />
                  </View>
                </View>
                
                <View style={styles.buttonContainer}>
                  <TouchableOpacity style={styles.saveButton} onPress={handleUpdateProfile}>
                    <MaterialCommunityIcons name="content-save" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
                    <Text style={styles.saveButtonText}>Save Changes</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.cancelButton} onPress={handleDiscardChanges}>
                    <MaterialCommunityIcons name="cancel" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.profileInfo}>
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Account Information</Text>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="at" size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Username</Text>
                      <Text style={styles.infoValue}>{username || 'Not set'}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="email" size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Email</Text>
                      <Text style={styles.infoValue}>{user?.email || 'Not available'}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="calendar" size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Date of Birth</Text>
                      <Text style={styles.infoValue}>{dateOfBirth}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="clock-time-eight" size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Account Created</Text>
                      <Text style={styles.infoValue}>
                        {user?.metadata.creationTime 
                          ? new Date(user.metadata.creationTime).toLocaleDateString() 
                          : 'Not available'}
                      </Text>
                    </View>
                  </View>
                </View>
                
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Fitness Information</Text>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons 
                      name="calendar-account" 
                      size={20} 
                      color={COLORS.primary} 
                      style={styles.infoIcon} 
                    />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Age</Text>
                      <Text style={styles.infoValue}>
                        {calculateAge(originalDateOfBirth) ? `${calculateAge(originalDateOfBirth)} years` : 'Not set'}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons 
                      name={gender === 'male' ? "gender-male" : gender === 'female' ? "gender-female" : "gender-male-female"} 
                      size={20} 
                      color={COLORS.primary} 
                      style={styles.infoIcon} 
                    />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Gender</Text>
                      <Text style={styles.infoValue}>
                        {gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : 'Not set'}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="human-male-height" size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Height</Text>
                      <Text style={styles.infoValue}>{height ? `${height} cm` : 'Not set'}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="weight-kilogram" size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Weight</Text>
                      <Text style={styles.infoValue}>{weight ? `${weight} kg` : 'Not set'}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name="fire" size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Basal Metabolic Rate (BMR)</Text>
                      <Text style={styles.infoValue}>
                        {calculateBMR() ? `${Math.round(calculateBMR()!)} kcal/day` : 'Not available'}
                      </Text>
                      <Text style={styles.activityLevelDescription}>
                        Calories your body needs at complete rest
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.infoRow}>
                    <MaterialCommunityIcons name={getActivityLevelIcon()} size={20} color={COLORS.primary} style={styles.infoIcon} />
                    <View style={styles.infoTextContainer}>
                      <Text style={styles.infoLabel}>Activity Level</Text>
                      <View style={styles.activityLevelRow}>
                        <Text style={styles.infoValue}>{activityLevelDescription}</Text>
                        {activityLevel && (
                          <View style={[
                            styles.activityLevelBadge, 
                            { backgroundColor: 
                              activityLevel === 1.4 ? COLORS.error :
                              activityLevel === 1.6 ? COLORS.warning :
                              COLORS.success
                            }
                          ]}>
                            <Text style={styles.activityLevelBadgeText}>
                              {activityLevel === 1.4 && 'Light'}
                              {activityLevel === 1.6 && 'Moderate'}
                              {activityLevel === 1.8 && 'Intense'}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.activityLevelDescription}>
                        {activityLevel === 1.4 && 'Little to no regular exercise'}
                        {activityLevel === 1.6 && 'Regular exercise 3-5 times a week'}
                        {activityLevel === 1.8 && 'Daily exercise or intense training'}
                      </Text>
                    </View>
                  </View>
                  
                  <TouchableOpacity style={styles.editFitnessButton} onPress={handleEditFitness}>
                    <MaterialCommunityIcons name="pencil" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
                    <Text style={styles.editFitnessButtonText}>Update Fitness Info</Text>
                  </TouchableOpacity>
                </View>
                
                <View style={styles.buttonContainer}>
                  <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
                    <MaterialCommunityIcons name="account-edit" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
                    <Text style={styles.editButtonText}>Edit Profile</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <MaterialCommunityIcons name="logout" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
                    <Text style={styles.logoutButtonText}>Logout</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.l,
    paddingHorizontal: SPACING.m,
    paddingTop: 60,
  },
  headerTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text.onPrimary,
    marginBottom: 0,
  },
  headerRight: {
    width: 40,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButton: {
    zIndex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  contentContainer: {
    padding: SPACING.l,
  },
  loadingContainer: {
    padding: SPACING.xxl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    marginBottom: SPACING.m,
  },
  username: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text.primary,
    marginBottom: 2,
  },
  usernameTag: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.secondary,
  },
  profileInfo: {
    marginBottom: SPACING.l,
  },
  editForm: {
    marginBottom: SPACING.l,
  },
  card: {
    ...COMPONENTS.card,
    marginBottom: SPACING.l,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.m,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  infoIcon: {
    marginRight: SPACING.m,
    width: 24,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    marginBottom: 2,
  },
  infoValue: {
    ...TYPOGRAPHY.body1,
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
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: COLORS.text.primary,
    marginLeft: SPACING.s,
  },
  inputHelper: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.tertiary,
    marginTop: SPACING.xs,
    marginLeft: SPACING.s,
  },
  buttonContainer: {
    marginTop: SPACING.l,
    gap: SPACING.m,
  },
  editButton: {
    ...COMPONENTS.primaryButton,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  saveButton: {
    ...COMPONENTS.primaryButton,
    backgroundColor: COLORS.success,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  cancelButton: {
    ...COMPONENTS.secondaryButton,
    backgroundColor: COLORS.error,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  logoutButton: {
    ...COMPONENTS.primaryButton,
    backgroundColor: COLORS.error,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  buttonIcon: {
    marginRight: SPACING.xs,
  },
  editFitnessButton: {
    ...COMPONENTS.secondaryButton,
    backgroundColor: COLORS.primary,
    marginTop: SPACING.m,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editFitnessButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  activityLevelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activityLevelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  activityLevelBadgeText: {
    ...TYPOGRAPHY.caption,
    color: 'white',
    fontWeight: 'bold',
  },
  activityLevelDescription: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    marginTop: 4,
  },
});

export default ProfileScreen;

