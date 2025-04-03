import React from "react";
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import Icon from "react-native-vector-icons/FontAwesome";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';

const DietMain = ({ navigation }: { navigation: any }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate("Main")}>
        <Icon name="arrow-left" size={24} color={COLORS.primary} />
      </TouchableOpacity>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Nutrition</Text>
        
        <View style={styles.heroSection}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="food-apple-outline" size={60} color={COLORS.primary} />
          </View>
          <Text style={styles.heroText}>Track your meals and monitor your nutritional intake</Text>
        </View>
        
        <View style={styles.featuresContainer}>
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate("CalorieCalculator")}
          >
            <LinearGradient
              colors={[COLORS.primary, COLORS.primaryDark]}
              style={styles.featureGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.featureIconContainer}>
                <MaterialCommunityIcons name="calculator-variant" size={28} color={COLORS.text.onPrimary} />
              </View>
              <View style={styles.featureContent}>
                <Text style={styles.featureTitle}>BMR Calculator</Text>
                <Text style={styles.featureDescription}>Calculate your daily calorie needs</Text>
              </View>
              <Icon name="chevron-right" size={16} color={COLORS.text.onPrimary} />
            </LinearGradient>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.featureCard}
            onPress={() => navigation.navigate("DietMeals")}
          >
            <LinearGradient
              colors={[COLORS.primary, COLORS.primaryDark]}
              style={styles.featureGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.featureIconContainer}>
                <MaterialCommunityIcons name="food-variant" size={28} color={COLORS.text.onPrimary} />
              </View>
              <View style={styles.featureContent}>
                <Text style={styles.featureTitle}>Meal Tracking</Text>
                <Text style={styles.featureDescription}>Log your daily meals and calories</Text>
              </View>
              <Icon name="chevron-right" size={16} color={COLORS.text.onPrimary} />
            </LinearGradient>
          </TouchableOpacity>
        </View>
        
        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>NUTRITION TIPS</Text>
          
          <View style={styles.tipCard}>
            <MaterialCommunityIcons name="fruit-watermelon" size={20} color={COLORS.primary} style={styles.tipIcon} />
            <Text style={styles.tipText}>
              Aim to eat at least five portions of fruits and vegetables each day.
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <MaterialCommunityIcons name="water" size={20} color={COLORS.primary} style={styles.tipIcon} />
            <Text style={styles.tipText}>
              Stay hydrated by drinking 8 glasses of water daily.
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <MaterialCommunityIcons name="silverware-fork-knife" size={20} color={COLORS.primary} style={styles.tipIcon} />
            <Text style={styles.tipText}>
              Control portion sizes to avoid overeating.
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
  featuresContainer: {
    marginBottom: SPACING.xl,
  },
  featureCard: {
    height: 100,
    borderRadius: 16,
    marginBottom: SPACING.m,
    overflow: 'hidden',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  featureGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.l,
  },
  featureIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.m,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text.onPrimary,
    marginBottom: 0,
  },
  featureDescription: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text.onPrimary,
    opacity: 0.9,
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

export default DietMain;