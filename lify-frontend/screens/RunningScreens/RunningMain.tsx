import React from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome5';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';

const RunningMain = ({ navigation }: { navigation: any }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Main')}>
        <Icon name="arrow-left" size={24} color={COLORS.primary} />
      </TouchableOpacity>
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Running</Text>
        
        <View style={styles.heroSection}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="run-fast" size={60} color={COLORS.primary} />
          </View>
          <Text style={styles.heroText}>Track your runs, set goals, and improve your performance</Text>
        </View>
        
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={styles.mainButton} 
            onPress={() => navigation.navigate('RunningSessionScreen')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[COLORS.primary, COLORS.primaryDark]}
              style={styles.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Icon name="play" size={22} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
              <Text style={styles.buttonText}>Start Running</Text>
            </LinearGradient>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.secondaryButton}
            activeOpacity={0.8} 
            onPress={() => navigation.navigate('GoalRunScreen')}
          >
            <Icon name="route" size={22} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
            <Text style={styles.buttonText}>Generate Route</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.secondaryButton} 
            onPress={() => navigation.navigate('RunningHistoryScreen')}
            activeOpacity={0.8}
          >
            <Icon name="history" size={22} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
            <Text style={styles.buttonText}>View History</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.infoCard}>
          <View style={styles.infoIconContainer}>
            <MaterialCommunityIcons name="information-outline" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>Track Your Progress</Text>
            <Text style={styles.infoText}>
              Start a run to track your distance, pace, calories burned and route.
              Your data will be saved automatically when you finish.
            </Text>
          </View>
        </View>
        
        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>RUNNING TIPS</Text>
          
          <View style={styles.tipCard}>
            <MaterialCommunityIcons name="shoe-print" size={20} color={COLORS.primary} style={styles.tipIcon} />
            <Text style={styles.tipText}>
              Wear proper running shoes that provide good support and cushioning.
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <MaterialCommunityIcons name="water" size={20} color={COLORS.primary} style={styles.tipIcon} />
            <Text style={styles.tipText}>
              Stay hydrated before, during, and after your runs.
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <MaterialCommunityIcons name="heart-pulse" size={20} color={COLORS.primary} style={styles.tipIcon} />
            <Text style={styles.tipText}>
              Start with a warm-up and end with a cool-down to prevent injuries.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    zIndex: 10,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.l,
    paddingTop: 100,
    paddingBottom: SPACING.xxl,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    marginBottom: SPACING.l,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.m,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  heroText: {
    ...TYPOGRAPHY.body1,
    textAlign: 'center',
    color: COLORS.text.secondary,
  },
  buttonContainer: {
    marginBottom: SPACING.xl,
  },
  mainButton: {
    height: 60,
    borderRadius: 12,
    marginBottom: SPACING.m,
    overflow: 'hidden',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  buttonGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.l,
  },
  button: {
    ...COMPONENTS.primaryButton,
    height: 54,
    marginBottom: SPACING.m,
  },
  secondaryButton: {
    ...COMPONENTS.primaryButton,
    height: 54,
    marginBottom: SPACING.m,
  },
  buttonIcon: {
    marginRight: SPACING.s,
  },
  buttonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  infoCard: {
    ...COMPONENTS.card,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.l,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.info,
  },
  infoIconContainer: {
    width: 40,
    alignItems: 'center',
    marginRight: SPACING.m,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.xs,
  },
  infoText: {
    ...TYPOGRAPHY.body2,
  },
  tipsSection: {
    marginBottom: SPACING.xxl,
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
    alignItems: 'flex-start',
    paddingVertical: SPACING.m,
    marginBottom: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
  },
  tipIcon: {
    marginRight: SPACING.m,
    marginTop: 2,
  },
  tipText: {
    ...TYPOGRAPHY.body2,
    flex: 1,
  },
});

export default RunningMain;
