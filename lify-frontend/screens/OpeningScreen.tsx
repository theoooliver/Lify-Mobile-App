import React, { useEffect } from 'react';
import { SafeAreaView, View, Image, Text, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TYPOGRAPHY, SPACING } from '../styles/StyleSystem';

function OpeningScreen({ navigation }: { navigation: any }) {
  // Create animated values
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.8)).current;
  
  useEffect(() => {
    // Start animations when component mounts
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      })
    ]).start();
    
    // Navigate to Login after delay
    const timer = setTimeout(() => {
      navigation.navigate('Login');
    }, 3000);

    return () => clearTimeout(timer);
  }, [fadeAnim, scaleAnim, navigation]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={[COLORS.primaryDark, COLORS.primary]}
        style={styles.background}
      />
      
      <View style={styles.container}>
        <Animated.View 
          style={{
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }}
        >
          <Image
            source={require('../assets/images/whitelify_logo.png')}
            style={styles.image}
            resizeMode="contain"
          />
          
          <Text style={styles.text}>Lify</Text>
          <Text style={styles.tagline}>Your Fitness Journey Begins</Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    height: 250,
    width: 250,
    marginBottom: SPACING.l,
  },
  text: {
    color: COLORS.text.onPrimary,
    fontSize: 48,
    textAlign: "center",
    fontFamily: 'Electrolize-Regular',
    marginBottom: SPACING.m,
  },
  tagline: {
    color: COLORS.text.onPrimary,
    fontSize: 18,
    textAlign: "center",
    opacity: 0.8,
  },
});

export default OpeningScreen;