import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, AppState, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { auth } from '../../firebaseConfig';
import axios from 'axios';
import Icon from 'react-native-vector-icons/FontAwesome5';
import * as TaskManager from 'expo-task-manager';

import { StackNavigationProp } from '@react-navigation/stack';
import { ParamListBase } from '@react-navigation/native';

type RunningSessionScreenProps = {
  navigation: StackNavigationProp<ParamListBase>;
  route?: {
    params?: {
      plannedRoute?: Array<{ latitude: number; longitude: number }>;
      goalDistance?: number; 
    }
  }
};

const LOCATION_TASK_NAME = 'background-location-tracking';
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }: { 
  data?: { locations: Location.LocationObject[] }, 
  error?: any 
}) => {
  if (error) {
    console.error('Error in background location task:', error);
    return Promise.resolve();
  }
  if (data && data.locations) {
    const { locations } = data;
    console.log('Background location:', locations);
  }
  return Promise.resolve();
});

const RunningSessionScreen = ({ navigation, route }: RunningSessionScreenProps) => {
  // Session state
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [distance, setDistance] = useState(0);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [calories, setCalories] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isInBackground, setIsInBackground] = useState(false);
  
  // Location tracking
  const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<Array<{latitude: number, longitude: number}>>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  
  // References
  const locationSubscription = useRef<Location.LocationSubscription | null>(null);
  const timerInterval = useRef<NodeJS.Timeout | null>(null);
  
  // Map reference
  const mapRef = useRef<MapView | null>(null);

  // Planned route and goal distance
  const plannedRoute = route?.params?.plannedRoute;
  const goalDistance = route?.params?.goalDistance;

  // Request permissions when component mounts
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        Alert.alert('Permission Denied', 'Location permission is required for tracking your run.');
        return;
      }
      
      let initialLocation = await Location.getCurrentPositionAsync({});
      setLocation(initialLocation.coords);
    })();
    
    // Clean up on unmount
    return () => {
      stopLocationTracking();
      if (timerInterval.current !== null) {
        clearInterval(timerInterval.current);
      }
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'background' && isActive) {
        // App went to background during active run
        setIsInBackground(true);
        // set up notification here!
      } else if (nextAppState === 'active' && isInBackground) {
        // App came back from background
        setIsInBackground(false);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [isActive, isInBackground]);

  useEffect(() => {
    if (plannedRoute && plannedRoute.length > 0) {
      setRouteCoordinates(plannedRoute);
      
      // Fit map to show the entire planned route
      if (mapRef.current) {
        mapRef.current.fitToCoordinates(plannedRoute, {
          edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
          animated: true,
        });
      }
    }
  }, [plannedRoute]);

  // Start tracking location
  const startLocationTracking = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        Alert.alert('Permission Denied', 'Location permission is required for tracking your run.');
        return;
      }
      
      // Request background permission on iOS
      if (Platform.OS === 'ios') {
        let { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
        if (bgStatus !== 'granted') {
          Alert.alert(
            'Background Permission Denied',
            'For the best experience, please enable "Always" location permission in Settings.'
          );
          // Continue anyway - we can still track in foreground
        }
      }
      
      // Start location tracking with platform-specific settings
      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Platform.OS === 'ios' 
            ? Location.Accuracy.BestForNavigation 
            : Location.Accuracy.High,
          distanceInterval: Platform.OS === 'ios' ? 5 : 5,
          timeInterval: Platform.OS === 'ios' ? 1000 : 1000,
        },
        (newLocation) => {
          const { latitude, longitude } = newLocation.coords;
          
          // Update current location
          setLocation(newLocation.coords);
          
          // Update GPS accuracy
          setGpsAccuracy(newLocation.coords.accuracy);
          
          // Update route path with new coordinates
          setRouteCoordinates(prevCoordinates => {
            // If this is a new session or the first point, just add it
            if (prevCoordinates.length === 0) {
              return [{ latitude, longitude }];
            }
            
            // Add the new coordinate to the path
            const newCoordinates = [...prevCoordinates, { latitude, longitude }];
            
            // Calculate new distance
            if (!isPaused) {
              const lastCoord = prevCoordinates[prevCoordinates.length - 1];
              const newDistance = calculateDistance(
                lastCoord.latitude,
                lastCoord.longitude,
                latitude,
                longitude
              );
              setDistance(prevDistance => prevDistance + newDistance);
              
              // Calculate current speed (m/s)
              setCurrentSpeed(newLocation.coords.speed ?? 0);
              
              // Estimate calories burned using improved calculation
              setCalories(calculateCalories(distance, seconds));
            }
            
            return newCoordinates;
          });
          
          // Center map on user location
          if (mapRef.current) {
            mapRef.current.animateToRegion({
              latitude,
              longitude,
              latitudeDelta: 0.005,
              longitudeDelta: 0.005,
            }, 500);
          }
        }
      );
    } catch (err) {
      console.error("Error tracking location:", err);
      Alert.alert("Error", "Failed to track location");
    }
  };

  // Stop tracking location
  const stopLocationTracking = () => {
    if (locationSubscription.current) {
      locationSubscription.current.remove();
      locationSubscription.current = null;
    }
  };

  // Calculate distance between two coordinates in kilometers
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2); 
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
    const distance = R * c; // Distance in km
    return distance;
  };
  
  const deg2rad = (deg: number) => {
    return deg * (Math.PI/180);
  };

  // calorieCalc formula
  const calculateCalories = (distanceKm: number, durationSeconds: number) => {
    // change - ask for user calories later
    const defaultWeightKg = 70; // Default weight in kg
    const MET = 8; // Metabolic Equivalent for running (varies by pace)
    const durationHours = durationSeconds / 3600;
    return MET * defaultWeightKg * durationHours;
  };

  // Format seconds into MM:SS
  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  };

  // Start the running session
  const startRun = () => {
    setIsActive(true);
    setIsPaused(false);
    startLocationTracking();
    
    // Start timer
    timerInterval.current = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);
  };

  // Pause the running session
  const pauseRun = () => {
    setIsPaused(true);
    if (timerInterval.current !== null) {
        clearInterval(timerInterval.current);
    }
  };

  // Resume the running session
  const resumeRun = () => {
    setIsPaused(false);
    timerInterval.current = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);
  };

  // End the running session and save data
  const endRun = async () => {
    setIsActive(false);
    setIsPaused(false);
    if (timerInterval.current !== null) {
        clearInterval(timerInterval.current);
    }
    stopLocationTracking();
    
    // Confirm save
    Alert.alert(
      "End Run",
      "Do you want to save this run?",
      [
        {
          text: "Discard",
          style: "cancel",
          onPress: () => {
            Alert.alert(
              "Confirm Discard",
              "Are you sure you want to discard this run?",
              [
                { text: "Cancel", style: "cancel" },
                { text: "Discard", style: "destructive", onPress: () => navigation.goBack() }
              ]
            );
          }
        },
        {
          text: "Save",
          onPress: saveRunData
        }
      ]
    );
  };

  // Save run data to backend
  const saveRunData = async () => {
    setIsSaving(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        Alert.alert("Authentication Error", "Please sign in again");
        return;
      }
      
      const response = await axios.post(
        'https://lify-app-production.up.railway.app/api/running/activity', // updated endpoint
        {
          distance: distance.toFixed(2),
          duration: seconds,
          averagePace: seconds > 0 ? (seconds / 60 / distance).toFixed(2) : 0,
          calories: Math.round(calories),
          startTime: new Date(Date.now() - seconds * 1000).toISOString(),
          endTime: new Date().toISOString(),
          gpsTrace: routeCoordinates
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      
      Alert.alert("Success", "Run saved successfully!");
      navigation.navigate('RunningMain');
    } catch (error) {
      console.error('Error saving run:', error);
      Alert.alert("Error", "Failed to save run");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Map View */}
      <View style={styles.mapContainer}>
        {location ? (
          <MapView
            ref={mapRef}
            style={styles.map}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined} // Use Apple Maps on iOS
            initialRegion={{
              latitude: location.latitude,
              longitude: location.longitude,
              latitudeDelta: 0.005,
              longitudeDelta: 0.005,
            }}
            showsUserLocation
            followsUserLocation
          >
            {routeCoordinates.length > 0 && (
              <Polyline
                coordinates={routeCoordinates}
                strokeWidth={5}
                strokeColor="#3D8E33"
              />
            )}
            {routeCoordinates.length > 0 && (
              <Marker
                coordinate={routeCoordinates[0]}
                title="Start"
                pinColor="green"
              />
            )}
          </MapView>
        ) : (
          <View style={styles.loadingContainer}>
            <Text>Loading map...</Text>
          </View>
        )}
      </View>
      
      {/* GPS Indicator */}
      <View style={[
        styles.gpsIndicator,
        {backgroundColor: gpsAccuracy && gpsAccuracy > 30 ? '#ffebee' : '#f5f5f5'}
      ]}>
        <Text style={styles.gpsText}>
          GPS: {gpsAccuracy 
            ? gpsAccuracy < 10 ? '🟢 Excellent' 
            : gpsAccuracy < 30 ? '🟡 Good' 
            : gpsAccuracy < 100 ? '🟠 Fair' 
            : '🔴 Poor'
            : '⚪ Unknown'}
        </Text>
        {gpsAccuracy && gpsAccuracy > 30 && (
          <Text style={styles.gpsWarning}>
            Poor GPS signal may affect tracking accuracy
          </Text>
        )}
      </View>
      
      {/* Stats Panel */}
      <View style={styles.statsContainer}>
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>Time</Text>
          <Text style={styles.statValue}>{formatTime(seconds)}</Text>
        </View>
        
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>Distance</Text>
          <Text style={styles.statValue}>{distance.toFixed(2)} km</Text>
        </View>
        
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>Pace</Text>
          <Text style={styles.statValue}>
            {seconds > 0 && distance > 0.01
              ? `${(seconds / 60 / distance).toFixed(2)} min/km`
              : "0:00"}
          </Text>
        </View>
        
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>Calories</Text>
          <Text style={styles.statValue}>{Math.round(calories)}</Text>
        </View>

        {goalDistance && (
          <View style={styles.goalProgressContainer}>
            <Text style={styles.goalLabel}>Goal: {goalDistance.toFixed(1)} km</Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${Math.min(100, (distance / goalDistance) * 100)}%` }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>{((distance / goalDistance) * 100).toFixed(0)}%</Text>
          </View>
        )}
      </View>
      
      {/* Control Buttons */}
      <View style={styles.controlsContainer}>
        {!isActive && (
          <TouchableOpacity style={styles.startButton} onPress={startRun}>
            <Icon name="play" size={24} color="#fff" />
            <Text style={styles.buttonText}>Start Run</Text>
          </TouchableOpacity>
        )}
        
        {isActive && !isPaused && (
          <View style={styles.activeControls}>
            <TouchableOpacity style={styles.controlButton} onPress={pauseRun}>
              <Icon name="pause" size={24} color="#fff" />
              <Text style={styles.buttonText}>Pause</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.controlButton, styles.endButton]} onPress={endRun}>
              <Icon name="stop" size={24} color="#fff" />
              <Text style={styles.buttonText}>End</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {isActive && isPaused && (
          <View style={styles.activeControls}>
            <TouchableOpacity 
              style={styles.controlButton} 
              onPress={resumeRun}
              disabled={isSaving}
            >
              <Icon name={isSaving ? "spinner" : "play"} size={24} color="#fff" />
              <Text style={styles.buttonText}>Resume</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.controlButton, styles.endButton]} 
              onPress={endRun}
              disabled={isSaving}
            >
              <Icon name={isSaving ? "spinner" : "stop"} size={24} color="#fff" />
              <Text style={styles.buttonText}>End</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapContainer: {
    flex: 3,
    overflow: 'hidden',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsIndicator: {
    padding: 10,
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
  },
  gpsText: {
    fontSize: 16,
    color: '#333',
  },
  gpsWarning: {
    fontSize: 12,
    color: '#d32f2f',
    marginTop: 5,
  },
  statsContainer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    backgroundColor: '#f5f5f5',
    borderTopWidth: 1,
    borderColor: '#e0e0e0',
  },
  statBlock: {
    width: '50%',
    padding: 10,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  goalProgressContainer: {
    width: '100%',
    padding: 10,
    alignItems: 'center',
  },
  goalLabel: {
    fontSize: 16,
    color: '#666',
  },
  progressBar: {
    width: '100%',
    height: 10,
    backgroundColor: '#e0e0e0',
    borderRadius: 5,
    overflow: 'hidden',
    marginVertical: 5,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3D8E33',
  },
  progressText: {
    fontSize: 14,
    color: '#333',
  },
  controlsContainer: {
    padding: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: '#3D8E33',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '80%',
  },
  activeControls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  controlButton: {
    backgroundColor: '#3D8E33',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '45%',
  },
  endButton: {
    backgroundColor: '#d32f2f',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 8,
  },
});

export default RunningSessionScreen;