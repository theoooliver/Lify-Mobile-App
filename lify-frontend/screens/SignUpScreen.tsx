import React, { useState } from 'react';
import { SafeAreaView, View, ScrollView, Text, TextInput, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';

function SignUpScreen({ navigation }: { navigation: any }) {
  const [date, setDate] = useState<Date | null>(null);
  const [show, setShow] = useState(false);

  interface DatePickerEvent {
    type: string;
    nativeEvent: {
      timestamp: number;
    };
  }

  const onChange = (event: DatePickerEvent, selectedDate?: Date | undefined) => {
    const currentDate = selectedDate || date;
    setShow(false); // Hide the picker after selecting a date
    setDate(currentDate);
  };

  const showDatepicker = () => {
    setShow(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        <Text style={styles.title}>
          {"Welcome to Lify"}
        </Text>
        <Text style={styles.label}>
          {"Please, enter your information:"}
          {"\n"}
        </Text>
        <Text style={styles.label}>
          {"Name"}
        </Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your name"
          onFocus={() => setShow(false)} // Hide the picker when this field is focused
        />
        <Text style={styles.label}>
          {"Date of Birth"}
        </Text>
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
            onTouchCancel={() => setShow(false)} // Hide the picker when touch is canceled
          />
        )}
        <Text style={styles.label}>
          {"Email"}
        </Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          onFocus={() => setShow(false)} // Hide the picker when this field is focused
        />
        <Text style={styles.label}>
          {"Password"}
        </Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Enter your password"
          secureTextEntry
          onFocus={() => setShow(false)} // Hide the picker when this field is focused
        />
        <Text style={styles.label}>
          {"Confirm Password"}
        </Text>
        <TextInput
          style={styles.inputBox}
          placeholder="Confirm your password"
          secureTextEntry
          onFocus={() => setShow(false)} // Hide the picker when this field is focused
        />
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Main')}
        >
          <Text style={styles.buttonText}>
            {"Sign up"}
          </Text>
        </TouchableOpacity>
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
    backgroundColor: "#FFFFFF",
    paddingTop: 62,
    alignItems: 'center',
  },
  title: {
    color: "#3D8E33",
    fontSize: 32,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 89,
  },
  label: {
    color: "#000000",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 1,
    marginLeft: 37,
    alignSelf: 'flex-start',
  },
  inputBox: {
    height: 51,
    backgroundColor: "#FFFFFF",
    borderColor: "#3D8E33",
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 14,
    width: '85%',
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  dateText: {
    color: "#000000",
  },
  button: {
    alignItems: "center",
    backgroundColor: "#3D8E33",
    borderColor: "#3D8E33",
    borderRadius: 33,
    borderWidth: 1,
    paddingVertical: 22,
    marginHorizontal: 40,
    marginBottom: 85,
    width: '85%',
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "bold",
  },
});

export default SignUpScreen;