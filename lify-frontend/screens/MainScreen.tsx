import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, ScrollView, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { auth } from '../firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/FontAwesome';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../styles/StyleSystem';

function MainScreen({ navigation }: { navigation: any }) {
  const [user, setUser] = useState<any>(null);
  const [username, setUsername] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const firestore = getFirestore();

  useEffect(() => {
    // Listen for authentication state changes
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // Fetch username from Firestore
        try {
          const userDocRef = doc(firestore, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            // Use username display or fallback to username, both from Firestore
            setUsername(userData.usernameDisplay || userData.username || '');
          }
        } catch (error) {
          console.error('Error fetching username:', error);
        }
      }
      
      setLoading(false);
    });

    // Clean up the listener on unmount
    return unsubscribe;
  }, []);

  // Refresh user data when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      const fetchUserData = async () => {
        if (user) {
          try {
            const userDocRef = doc(firestore, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            
            if (userDoc.exists()) {
              const userData = userDoc.data();
              setUsername(userData.usernameDisplay || userData.username || '');
            }
          } catch (error) {
            console.error('Error refreshing user data:', error);
          }
        }
      };

      fetchUserData();
    }, [user])
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header with gradient */}
      <LinearGradient
        colors={[COLORS.primaryDark, COLORS.primary]}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.greeting}>
            Hello, {username ? username : (user?.displayName || 'Fitness Enthusiast')}!
          </Text>
          <TouchableOpacity 
            style={styles.profileButton} 
            onPress={() => navigation.navigate('Profile')}
          >
            <Icon name="user-circle" size={40} color={COLORS.text.onPrimary} />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>FITNESS MODULES</Text>
        
        {/* Workout Section */}
        <TouchableOpacity 
          style={styles.moduleCard} 
          onPress={() => navigation.navigate('WorkoutMain')}
          activeOpacity={0.8}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="dumbbell" 
              size={54} 
              color={COLORS.primary} 
            />
          </View>
          <View style={styles.moduleContent}>
            <Text style={styles.moduleTitle}>Workout</Text>
            <Text style={styles.moduleDescription}>
              Create and manage your fitness routines
            </Text>
            <Icon name="chevron-right" size={16} color={COLORS.text.secondary} />
          </View>
        </TouchableOpacity>
        
        {/* Diet Section */}
        <TouchableOpacity 
          style={styles.moduleCard} 
          onPress={() => navigation.navigate('MealDisplay')}
          activeOpacity={0.8}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="food-apple-outline" 
              size={54} 
              color={COLORS.primary} 
            />
          </View>
          <View style={styles.moduleContent}>
            <Text style={styles.moduleTitle}>Diet</Text>
            <Text style={styles.moduleDescription}>
              Track your nutrition and meal plans
            </Text>
            <Icon name="chevron-right" size={16} color={COLORS.text.secondary} />
          </View>
        </TouchableOpacity>
        
        {/* Running Section */}
        <TouchableOpacity 
          style={styles.moduleCard} 
          onPress={() => navigation.navigate('RunningMain')}
          activeOpacity={0.8}
        >
          <View style={styles.iconContainer}>
            <MaterialCommunityIcons 
              name="run-fast" 
              size={54} 
              color={COLORS.primary} 
            />
          </View>
          <View style={styles.moduleContent}>
            <Text style={styles.moduleTitle}>Running</Text>
            <Text style={styles.moduleDescription}>
              Track your runs and cardio activities
            </Text>
            <Icon name="chevron-right" size={16} color={COLORS.text.secondary} />
          </View>
        </TouchableOpacity>
        
        {/* Quick tips section */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>FITNESS TIPS</Text>
          <View style={styles.tipCard}>
            <MaterialCommunityIcons name="lightbulb-outline" size={24} color={COLORS.primary} />
            <Text style={styles.tipText}>
              Stay hydrated! Aim to drink at least 8 glasses of water daily.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.l,
  },
  greeting: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text.onPrimary,
    marginBottom: 0,
  },
  profileButton: {
    padding: SPACING.xs,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.l,
  },
  sectionTitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    fontWeight: 'bold',
    letterSpacing: 1.2,
    marginBottom: SPACING.m,
  },
  moduleCard: {
    ...COMPONENTS.card,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingVertical: SPACING.m,
    marginBottom: SPACING.l,
    backgroundColor: COLORS.surfaceLight,
  },
  iconContainer: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.m,
    borderRadius: 40,
    backgroundColor: COLORS.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  moduleContent: {
    flex: 1,
  },
  moduleTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.xs,
  },
  moduleDescription: {
    ...TYPOGRAPHY.body2,
    marginBottom: SPACING.s,
  },
  tipsContainer: {
    marginTop: SPACING.m,
    marginBottom: SPACING.xl,
  },
  tipsTitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text.secondary,
    fontWeight: 'bold',
    letterSpacing: 1.2,
    marginBottom: SPACING.m,
  },
  tipCard: {
    ...COMPONENTS.card,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9C4', // Light yellow for tips
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  tipText: {
    ...TYPOGRAPHY.body2,
    flex: 1,
    marginLeft: SPACING.m,
  },
});

export default MainScreen;