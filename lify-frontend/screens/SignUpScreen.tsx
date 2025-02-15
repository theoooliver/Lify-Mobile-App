import React, { useState } from 'react';
import { SafeAreaView, View, ScrollView, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';

function SignUpScreen({ navigation }: { navigation: any }) {
  const [name, setName] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [show, setShow] = useState(false);

  interface DatePickerEvent {
    type: string;
    nativeEvent: { timestamp: number; };
  }

  const onChange = (event: DatePickerEvent, selectedDate?: Date) => {
    const currentDate = selectedDate || date;
    setShow(false);
    setDate(currentDate);
  };

  const showDatepicker = () => {
    setShow(true);
  };

  const handleSignUp = async () => {
    // Validate that passwords match
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    // Build the payload; convert date to ISO string
    const payload = {
      email,
      password,
      displayName: name,
      dateOfBirth: date ? date.toISOString() : null,
    };

    try {
      const response = await fetch('http://localhost:3000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Registration failed');
      }

      const data = await response.json();
      console.log('Registration successful:', data);
      // Navigate to Main screen or another appropriate screen after sign-up
      navigation.navigate('Main');
    } catch (error: any) {
      console.error('Registration error:', error);
      Alert.alert('Registration Error', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        <Text style={styles.title}>Welcome to Lify</Text>
        <Text style={styles.label}>Please, enter your information:</Text>
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your name"
          value={name}
          onChangeText={setName}
          onFocus={() => setShow(false)}
        />
        <Text style={styles.label}>Date of Birth</Text>
        <TouchableOpacity onPress={showDatepicker} style={styles.inputBox}>
          <Text style={styles.dateText}>
            {date ? date.toLocaleDateString() : "MM/DD/YYYY"}
          </Text>
        </TouchableOpacity>
        {show && (
          <DateTimePicker
            testID="dateTimePicker"
            value={date || new Date()}
            mode="date"
            display="default"
            onChange={onChange}
            onTouchCancel={() => setShow(false)}
          />
        )}
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          onFocus={() => setShow(false)}
        />
        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          onFocus={() => setShow(false)}
        />
        <Text style={styles.label}>Confirm Password</Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Confirm your password"
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          onFocus={() => setShow(false)}
        />
        <TouchableOpacity style={styles.button} onPress={handleSignUp}>
          <Text style={styles.buttonText}>Sign up</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  scrollViewContent: { flexGrow: 1, backgroundColor: "#FFFFFF", paddingTop: 62, alignItems: 'center' },
  title: { color: "#3D8E33", fontSize: 32, fontWeight: "bold", textAlign: "center", marginBottom: 89 },
  label: { color: "#000000", fontSize: 15, fontWeight: "bold", marginBottom: 1, marginLeft: 37, alignSelf: 'flex-start' },
  inputBox: { height: 51, backgroundColor: "#FFFFFF", borderColor: "#3D8E33", borderRadius: 15, borderWidth: 1, marginBottom: 14, width: '85%', paddingHorizontal: 10, justifyContent: 'center' },
  dateText: { color: "#000000" },
  button: { alignItems: "center", backgroundColor: "#3D8E33", borderColor: "#3D8E33", borderRadius: 33, borderWidth: 1, paddingVertical: 22, marginHorizontal: 40, marginBottom: 85, width: '85%' },
  buttonText: { color: "#FFFFFF", fontSize: 24, fontWeight: "bold" },
});

export default SignUpScreen;