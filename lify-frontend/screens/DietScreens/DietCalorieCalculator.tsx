// Had to remake the page with some copilot help, but it should be working now / Base Calorie Calculator -Roderick
import React, { useState } from "react";
import { View, Text, TextInput, Button, StyleSheet, TouchableOpacity, Modal } from "react-native";
import { Picker } from "@react-native-picker/picker";
import Icon from "react-native-vector-icons/AntDesign";

const DietCalorieCalculator = ({ navigation }: { navigation: any }) => {
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState(""); // male or female dropdown menu
  const [bmr, setBMR] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  const calculateBMR = () => {
    const weightNum = parseFloat(weight);
    const heightNum = parseFloat(height);
    const ageNum = parseInt(age, 10);

    if (isNaN(weightNum) || isNaN(heightNum) || isNaN(ageNum) || !gender) {
      alert("Please enter valid values");
      return;
    }
      // Formula for BMR calculation is in metric -Roderick 
    let result = 0;
    if (gender === "male") {
      result = 88.386 + (13.397 * weightNum) + (4.799 * heightNum) - (5.677 * ageNum);
    } else if (gender === "female") {
      result = 447.593 + (9.247 * weightNum) + (3.098 * heightNum) - (4.330 * ageNum);
    }

    setBMR(result);
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.navigate("DietMain")}
            >
              <Icon name="leftsquareo" size={35} color="#3D8E33" />
            </TouchableOpacity>

      <Text style={styles.label}>Weight (kg):</Text>
      <TextInput style={styles.input} keyboardType="numeric" value={weight} onChangeText={setWeight} />

      <Text style={styles.label}>Height (cm):</Text>
      <TextInput style={styles.input} keyboardType="numeric" value={height} onChangeText={setHeight} />

      <Text style={styles.label}>Age:</Text>
      <TextInput style={styles.input} keyboardType="numeric" value={age} onChangeText={setAge} />

      <TouchableOpacity style={styles.pickerButton} onPress={() => setShowPicker(true)}>
        <Text style={styles.pickerButtonText}>{gender ? `Gender: ${gender}` : "Select Gender"}</Text>
      </TouchableOpacity>

      <Modal visible={showPicker} transparent={true} animationType="slide">
        <View style={styles.modalContainer}>
            <Text style={styles.pickerTitle}>Select Gender</Text>
            <Picker
              selectedValue={gender}
              onValueChange={(itemValue) => {
                setGender(itemValue);
                setShowPicker(false); 
              }}
              style={styles.picker}
            >
              <Picker.Item label="Male" value="male" />
              <Picker.Item label="Female" value="female" />
            </Picker>
        </View>
      </Modal>

      <Button title="Calculate BMR" onPress={calculateBMR} />

      {bmr !== null && <Text style={styles.result}>Your BMR is: {bmr.toFixed(2)} kcal/day</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
    padding: 20,
    paddingTop: 100,
  },
  label: {
    fontSize: 16,
    color: "#333",
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: "#f5f5f5",
  },
  result: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4CAF50",
    marginTop: 15,
  },
  backButton: {
    position: "absolute",
    top: 70,
    left: 30,
    zIndex: 1,
  },
  backButtonText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 16,
  },
  picker: {
    height: 50,
    width: "100%",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 5,
    marginTop: 5,
    backgroundColor: "#f5f5f5",
  },
  pickerButton: {
    backgroundColor: "#4CAF50",
    padding: 10,
    borderRadius: 5,
    marginTop: 10,
  },
  pickerButtonText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 16,
  },
 /* pickerBox: {
    width: 300,
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
  }, NOT USING RIGHT NOW */
  pickerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
});

export default DietCalorieCalculator;
