import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Font from 'expo-font';
import OpeningScreen from './screens/OpeningScreen';
import LoginScreen from './screens/LoginScreen';
import * as SplashScreen from 'expo-splash-screen';
import SignUpScreen from './screens/SignUpScreen';
import MainScreen from './screens/MainScreen';
import WorkoutMain from './screens/WorkoutScreens/WorkoutMain';
import WorkoutDetail from './screens/WorkoutScreens/WorkoutDetail';
import WorkoutEdit from './screens/WorkoutScreens/WorkoutEdit'; // Make sure this import is correct
import DietMain from './screens/DietScreens/DietMain';
import RunningMain from './screens/RunningScreens/RunningMain';
import CalorieCalculator from './screens/DietScreens/DietCalorieCalculator';
import DietMeals from './screens/DietScreens/DietMeals';
import ProfileScreen from './screens/ProfileScreen';
import ProfileSetupScreen from './screens/ProfileSetupScreen'; // Ensure this path is correct
import WorkoutCreation from './screens/WorkoutScreens/WorkoutCreation';
import RunningMap from './screens/RunningScreens/GoalRunScreen';
import RunningSessionScreen from './screens/RunningScreens/RunningSessionScreen';
import RunningHistoryScreen from './screens/RunningScreens/RunningHistoryScreen';
import GoalRunScreen from './screens/RunningScreens/GoalRunScreen';
import DietDisplay from './screens/DietScreens/MealDisplay';
import { StatusBar } from 'expo-status-bar';
import { COLORS } from './styles/StyleSystem';

const Stack = createNativeStackNavigator();

export default function App() {
  const [fontsLoaded, setFontsLoaded] = useState(false);

  const loadFonts = async () => {
    await Font.loadAsync({
      'Electrolize-Regular': require('./assets/fonts/Electrolize-Regular.ttf'),
    });
    setFontsLoaded(true);
  };

  useEffect(() => {
    SplashScreen.preventAutoHideAsync();
    loadFonts().then(() => SplashScreen.hideAsync());
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="dark" backgroundColor={COLORS.background} />
      <NavigationContainer>
        <Stack.Navigator initialRouteName="Opening" screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Opening" component={OpeningScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
          <Stack.Screen name="Main" component={MainScreen} />
          <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
          <Stack.Screen name="WorkoutMain" component={WorkoutMain} />
          <Stack.Screen name="WorkoutDetail" component={WorkoutDetail} />
          <Stack.Screen name="WorkoutEdit" component={WorkoutEdit} />
          <Stack.Screen name="DietMain" component={DietMain} />
          <Stack.Screen name="RunningMain" component={RunningMain} />
          <Stack.Screen name="GoalRunScreen" component={GoalRunScreen} />
          <Stack.Screen name="RunningSessionScreen" component={RunningSessionScreen} />
          <Stack.Screen name="RunningHistoryScreen" component={RunningHistoryScreen} />
          <Stack.Screen name="CalorieCalculator" component={CalorieCalculator} />
          <Stack.Screen name="DietMeals" component={DietMeals} />
          <Stack.Screen name="MealDisplay" component={DietDisplay} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
          <Stack.Screen name="WorkoutCreation" component={WorkoutCreation} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}
