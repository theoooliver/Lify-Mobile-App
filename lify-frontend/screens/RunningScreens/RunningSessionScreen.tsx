import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, AppState, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { auth } from '../../firebaseConfig';
import axios from 'axios';
import Icon from 'react-native-vector-icons/FontAwesome5';
import * as TaskManager from 'expo-task-manager';
import Constants from 'expo-constants';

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

async function requestLocationPermissions() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status === 'granted') {
    const backgroundStatus = await Location.requestBackgroundPermissionsAsync();
    if (backgroundStatus.status !== 'granted') {
      Alert.alert('Background location access is needed for tracking runs');
    }
  } else {
    Alert.alert('Location permission denied');
  }
}

// Default simulator coordinates
const SIMULATOR_DEFAULT_LOCATION = {
  latitude: 29.034974470863464,
  longitude: -81.3031914252584,
  latitudeDelta: 0.005,
  longitudeDelta: 0.005,
  altitude: 0,
  accuracy: 5,
  altitudeAccuracy: 5,
  heading: 0,
  speed: 0
};

// Check if running in simulator
const isSimulator = () => {
  return Platform.OS === 'ios' && !Platform.isPad && !Platform.isTV && 
    (!Constants.isDevice || Constants.debugMode);
};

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

  // Show a warning about Expo Go limitations
  useEffect(() => {
    if (Constants.appOwnership === 'expo') {
      Alert.alert(
        'Limited Location Tracking',
        'Background location tracking is limited in Expo Go. For full functionality, please use a development build.',
        [{ text: 'OK' }]
      );
    }
  }, []);

  // Request permissions when component mounts
  useEffect(() => {
    (async () => {
      await requestLocationPermissions();
      
      // If in simulator, use default location
      if (isSimulator()) {
        console.log('Running in simulator, using default location');
        setLocation(SIMULATOR_DEFAULT_LOCATION);
      } else {
        // Start tracking location if permission is granted
        startLocationTracking();
      }
    })();

    // Clean up when component unmounts
    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
      
      // Make sure to unregister the background task if necessary
      Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME).then(
        hasStarted => {
          if (hasStarted) {
            Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
          }
        }
      );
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

  useEffect(() => {
    // Check permissions periodically instead of using the listener
    const permissionCheckInterval = setInterval(async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Required',
          'Please enable location services to track your run'
        );
      }
    }, 30000); // Check every 30 seconds
    
    return () => {
      clearInterval(permissionCheckInterval);
    };
  }, []);

  // Function to start tracking location
  const startLocationTracking = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        Alert.alert(
          'Location Permission Required',
          'Please enable location services to track your run'
        );
        return;
      }

      // If in simulator, simulate location updates
      if (isSimulator()) {
        // Set initial location
        setLocation(SIMULATOR_DEFAULT_LOCATION);
        
        // Simulate a location watch by adding the initial location to route coordinates
        const newCoords = {
          latitude: SIMULATOR_DEFAULT_LOCATION.latitude,
          longitude: SIMULATOR_DEFAULT_LOCATION.longitude
        };
        setRouteCoordinates(prev => [...prev, newCoords]);
        return;
      }

      // Start foreground updates with error handling for real devices
      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 5, // Update every 5 meters
          timeInterval: 1000   // Update every 1 second
        },
        newLocation => {
          // Only use high accuracy readings to reduce error
          if (newLocation.coords.accuracy !== null && newLocation.coords.accuracy <= 15) {  // Only accept readings with 15m accuracy or better
            console.log('New location:', newLocation);
            setLocation(newLocation.coords);
            setGpsAccuracy(newLocation.coords.accuracy);
            
            // Add to route coordinates for drawing on map
            const newCoords = {
              latitude: newLocation.coords.latitude,
              longitude: newLocation.coords.longitude
            };
            if (isValidCoordinate(newCoords)) {
              setRouteCoordinates(prev => [...prev, newCoords]);
              // Update distance calculation
              updateDistance(newCoords);
            }
          }
        }
      );
    } catch (error) {
      console.error('Error starting location tracking:', error);
      setErrorMsg('Failed to start location tracking');
    }
  };

  // Add this function to smooth GPS data
  const isValidCoordinate = (newCoords: {latitude: number, longitude: number}) => {
    if (routeCoordinates.length < 2) return true;
    
    const lastCoord = routeCoordinates[routeCoordinates.length - 1];
    const prevCoord = routeCoordinates[routeCoordinates.length - 2];
    
    // Calculate speeds between points to detect anomalies
    const lastSegmentDistance = calculateDistance(
      prevCoord.latitude, prevCoord.longitude, 
      lastCoord.latitude, lastCoord.longitude
    );
    
    const newSegmentDistance = calculateDistance(
      lastCoord.latitude, lastCoord.longitude,
      newCoords.latitude, newCoords.longitude
    );
    
    const timeInterval = 1; // Assuming 1 second between readings
    const lastSpeed = lastSegmentDistance / timeInterval; // meters per second
    const newSpeed = newSegmentDistance / timeInterval; // meters per second
    
    // If new speed is more than 3x the previous speed, it's likely an error
    // Max human running speed is about 10 m/s (36 km/h), so filter anything above
    return newSpeed < 10 && newSpeed < lastSpeed * 3;
  };

  // Stop tracking location
  const stopLocationTracking = () => {
    if (locationSubscription.current) {
      locationSubscription.current.remove();
      locationSubscription.current = null;
    }
  };

  // Calculate distance between two coordinates using the Haversine formula
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
             Math.cos(φ1) * Math.cos(φ2) *
             Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in meters
  };

  // Update total distance when new coordinates are added
  const updateDistance = (newCoords: {latitude: number, longitude: number}) => {
    if (routeCoordinates.length > 0) {
      const lastCoord = routeCoordinates[routeCoordinates.length - 1];
      const segmentDistance = calculateDistance(
        lastCoord.latitude, 
        lastCoord.longitude, 
        newCoords.latitude, 
        newCoords.longitude
      );
      
      // Much stricter filtering - GPS can easily add phantom movements
      if (segmentDistance > 3 && segmentDistance < 50) {
        // Apply correction factor for GPS inaccuracies
        const correctedDistance = segmentDistance * 0.95 / 1000; // Increased from 0.9 to 0.95
        
        // Update distance state
        setDistance(prevDistance => {
          // Calculate calories INSIDE this callback to use the updated distance
          const updatedDistance = prevDistance + correctedDistance;
          setCalories(calculateCalories(updatedDistance, seconds));
          return updatedDistance;
        });
      }
    }
  };

  // calorieCalc formula
  const calculateCalories = (distanceKm: number, durationSeconds: number) => {
    // Standard weight - later you can get this from user profile
    const defaultWeightKg = 70; 
    
    // Calculate pace (min/km) to determine appropriate MET value
    let MET = 8; // Default value
    if (durationSeconds > 0 && distanceKm > 0) {
      const paceMinPerKm = (durationSeconds / 60) / distanceKm;
      
      // Adjust MET based on pace (slower pace = lower MET)
      if (paceMinPerKm > 8) { // Very slow jogging or walking
        MET = 4.5;
      } else if (paceMinPerKm > 6) { // Slow jogging
        MET = 6;
      } else if (paceMinPerKm > 5) { // Moderate running
        MET = 8;
      } else { // Fast running
        MET = 10;
      }
    }
    
    // Proper calorie formula: MET × weight(kg) × duration(hours)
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
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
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
