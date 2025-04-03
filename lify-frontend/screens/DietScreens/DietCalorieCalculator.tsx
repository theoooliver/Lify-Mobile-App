import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Modal, ScrollView, ActivityIndicator } from "react-native";
import { Picker } from "@react-native-picker/picker";
import Icon from "react-native-vector-icons/FontAwesome";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { COLORS, TYPOGRAPHY, SPACING, COMPONENTS } from '../../styles/StyleSystem';

const DietCalorieCalculator = ({ navigation }: { navigation: any }) => {
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState(""); // male or female dropdown menu
  const [bmr, setBMR] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [calculating, setCalculating] = useState(false);

  const calculateBMR = () => {
    const weightNum = parseFloat(weight);
    const heightNum = parseFloat(height);
    const ageNum = parseInt(age, 10);

    if (isNaN(weightNum) || isNaN(heightNum) || isNaN(ageNum) || !gender) {
      alert("Please enter valid values");
      return;
    }

    setCalculating(true);
    
    // Simulate calculation delay
    setTimeout(() => {
      let result = 0;
      if (gender === "male") {
        result = 88.386 + (13.397 * weightNum) + (4.799 * heightNum) - (5.677 * ageNum);
      } else if (gender === "female") {
        result = 447.593 + (9.247 * weightNum) + (3.098 * heightNum) - (4.330 * ageNum);
      }
  
      setBMR(result);
      setCalculating(false);
    }, 1000);
  };

  return (
    <ScrollView style={styles.scrollView}>
      <View style={styles.container}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('DietMain')}>
          <Icon name="arrow-left" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        
        <Text style={styles.title}>BMR Calculator</Text>
        <Text style={styles.subtitle}>Calculate your Basal Metabolic Rate</Text>
        
        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Weight (kg)</Text>
            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="weight-kilogram" size={20} color={COLORS.text.secondary} />
              <TextInput 
                style={styles.input} 
                keyboardType="numeric" 
                value={weight} 
                onChangeText={setWeight}
                placeholder="Enter your weight" 
                placeholderTextColor={COLORS.text.tertiary}
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Height (cm)</Text>
            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="human-male-height" size={20} color={COLORS.text.secondary} />
              <TextInput 
                style={styles.input} 
                keyboardType="numeric" 
                value={height} 
                onChangeText={setHeight}
                placeholder="Enter your height"
                placeholderTextColor={COLORS.text.tertiary}
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Age</Text>
            <View style={styles.inputContainer}>
              <MaterialCommunityIcons name="calendar" size={20} color={COLORS.text.secondary} />
              <TextInput 
                style={styles.input} 
                keyboardType="numeric" 
                value={age} 
                onChangeText={setAge}
                placeholder="Enter your age"
                placeholderTextColor={COLORS.text.tertiary}
              />
            </View>
          </View>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Gender</Text>
            <TouchableOpacity style={styles.pickerButton} onPress={() => setShowPicker(true)}>
              <MaterialCommunityIcons 
                name={gender === "male" ? "gender-male" : gender === "female" ? "gender-female" : "gender-male-female"} 
                size={20} 
                color={COLORS.text.secondary}
              />
              <Text style={styles.pickerButtonText}>
                {gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : "Select Gender"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        
        <TouchableOpacity 
          style={styles.calculateButton} 
          onPress={calculateBMR}
          disabled={calculating}
        >
          {calculating ? (
            <ActivityIndicator color={COLORS.text.onPrimary} size="small" />
          ) : (
            <>
              <MaterialCommunityIcons name="calculator" size={20} color={COLORS.text.onPrimary} style={styles.buttonIcon} />
              <Text style={styles.calculateButtonText}>Calculate BMR</Text>
            </>
          )}
        </TouchableOpacity>
        
        {bmr !== null && (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>Your BMR is:</Text>
            <Text style={styles.resultValue}>{bmr.toFixed(0)} kcal/day</Text>
            <Text style={styles.resultInfo}>
              This is the number of calories your body needs at rest to maintain basic functions.
            </Text>
          </View>
        )}
      </View>
      
      <Modal visible={showPicker} transparent={true} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Select Gender</Text>
            
            <TouchableOpacity 
              style={[
                styles.genderOption, 
                gender === "male" && styles.selectedGender
              ]} 
              onPress={() => {
                setGender("male");
                setShowPicker(false);
              }}
            >
              <MaterialCommunityIcons 
                name="gender-male" 
                size={24} 
                color={gender === "male" ? COLORS.text.onPrimary : COLORS.primary} 
              />
              <Text style={[
                styles.genderText,
                gender === "male" && styles.selectedGenderText
              ]}>Male</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[
                styles.genderOption, 
                gender === "female" && styles.selectedGender
              ]} 
              onPress={() => {
                setGender("female");
                setShowPicker(false);
              }}
            >
              <MaterialCommunityIcons 
                name="gender-female" 
                size={24} 
                color={gender === "female" ? COLORS.text.onPrimary : COLORS.primary} 
              />
              <Text style={[
                styles.genderText,
                gender === "female" && styles.selectedGenderText
              ]}>Female</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.closeButton} onPress={() => setShowPicker(false)}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    padding: SPACING.l,
    paddingTop: 100,
    paddingBottom: SPACING.xxl,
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
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
  },
  subtitle: {
    ...TYPOGRAPHY.body2,
    marginBottom: SPACING.l,
  },
  card: {
    ...COMPONENTS.card,
    marginVertical: SPACING.l,
  },
  inputGroup: {
    marginBottom: SPACING.m,
  },
  inputLabel: {
    ...TYPOGRAPHY.body2,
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
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
  },
  pickerButtonText: {
    ...TYPOGRAPHY.body1,
    marginLeft: SPACING.s,
  },
  buttonIcon: {
    marginRight: SPACING.xs,
  },
  calculateButton: {
    ...COMPONENTS.primaryButton,
    marginVertical: SPACING.l,
  },
  calculateButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.text.onPrimary,
  },
  resultCard: {
    ...COMPONENTS.card,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    padding: SPACING.l,
  },
  resultTitle: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.s,
  },
  resultValue: {
    ...TYPOGRAPHY.h1,
    color: COLORS.primary,
    marginBottom: SPACING.m,
  },
  resultInfo: {
    ...TYPOGRAPHY.body2,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.overlay,
  },
  modalContent: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.l,
    paddingTop: SPACING.m,
  },
  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.m,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    textAlign: 'center',
    marginBottom: SPACING.l,
  },
  genderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.m,
    borderRadius: 12,
    marginBottom: SPACING.m,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  selectedGender: {
    backgroundColor: COLORS.primary,
  },
  genderText: {
    ...TYPOGRAPHY.body1,
    marginLeft: SPACING.m,
    color: COLORS.primary,
  },
  selectedGenderText: {
    color: COLORS.text.onPrimary,
  },
  closeButton: {
    ...COMPONENTS.secondaryButton,
    marginTop: SPACING.m,
  },
  closeButtonText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
  },
});

export default DietCalorieCalculator;
