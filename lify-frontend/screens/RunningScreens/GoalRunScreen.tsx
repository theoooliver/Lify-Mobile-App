import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Alert, 
  TextInput,
  ActivityIndicator,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import MapView, { Polyline, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { auth } from '../../firebaseConfig';
import axios from 'axios';
import Icon from 'react-native-vector-icons/FontAwesome5';
import { StackNavigationProp } from '@react-navigation/stack';
import { ParamListBase } from '@react-navigation/native';
import Constants from 'expo-constants';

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

type GoalRunScreenProps = {
  navigation: StackNavigationProp<ParamListBase>;
};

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

const GoalRunScreen = ({ navigation }: GoalRunScreenProps) => {
  const [goalDistance, setGoalDistance] = useState<string>('3');
  const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [route, setRoute] = useState<Array<{latitude: number, longitude: number}>>([]);
  const [isGeneratingRoute, setIsGeneratingRoute] = useState<boolean>(false);
  const [isRoutePlanned, setIsRoutePlanned] = useState<boolean>(false);
  const [isLoopRoute, setIsLoopRoute] = useState<boolean>(false); // Track if the route is a loop
  const [routeShape, setRouteShape] = useState<string>('circle'); // Track the shape of the route
  
  // Map reference
  const mapRef = useRef<MapView | null>(null);

  // Get current location when component mounts
  useEffect(() => {
    let isMounted = true;
    
    (async () => {
      await requestLocationPermissions();
      
      try {
        // If in simulator, use default location
        if (isSimulator()) {
          console.log('Running in simulator, using default location');
          if (isMounted) {
            setLocation(SIMULATOR_DEFAULT_LOCATION);
            
            if (mapRef.current) {
              mapRef.current.animateToRegion({
                latitude: SIMULATOR_DEFAULT_LOCATION.latitude,
                longitude: SIMULATOR_DEFAULT_LOCATION.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              });
            }
          }
        } else {
          // Use high accuracy and longer timeout for initial position
          let initialLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Highest,
            timeInterval: 5000
          });
          
          console.log('Initial location:', initialLocation);
          
          // Only update state if component is still mounted
          if (isMounted) {
            setLocation(initialLocation.coords);
            
            // Center map on location
            if (mapRef.current) {
              mapRef.current.animateToRegion({
                latitude: initialLocation.coords.latitude,
                longitude: initialLocation.coords.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
              });
            }
          }
        }
      } catch (err) {
        console.error('Error getting initial position:', err);
        if (isMounted) {
          // Fallback to simulator coordinates on error
          setLocation(SIMULATOR_DEFAULT_LOCATION);
          Alert.alert('Location Error', 'Using default location for demonstration purposes.');
        }
      }
    })();
    
    // Cleanup function
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
      // Check location permissions when component mounts
      (async () => {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Location Permission Required',
            'Please enable location services to use the map'
          );
        }
      })();
  }, []);

  
  useEffect(() => {
    // Check permissions periodically
    const permissionCheckInterval = setInterval(async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Required',
          'Please enable location services to use the map'
        );
      }
    }, 60000); // Check every minute
    
    return () => {
      clearInterval(permissionCheckInterval);
    };
  }, []);

  // Generate a route based on goal distance
  const generateRoute = async () => {
    if (!location) {
      Alert.alert('Error', 'Unable to get your current location');
      return;
    }
    
    const goalKm = parseFloat(goalDistance);
    if (isNaN(goalKm) || goalKm <= 0 || goalKm > 20) {
      Alert.alert('Invalid Distance', 'Please enter a distance between 0.5 and 20 km');
      return;
    }
    
    setIsGeneratingRoute(true);
    
    try {
      const token = await auth.currentUser?.getIdToken();
      
      if (!token) {
        Alert.alert('Authentication Error', 'Please sign in again');
        setIsGeneratingRoute(false);
        return;
      }
      
      const response = await axios.get(
        'https://lify-app-production.up.railway.app/api/run-google/google-route',
        {
          params: {
            goal: goalKm,
            lat: location.latitude,
            lng: location.longitude,
            loop: isLoopRoute,
            shape: routeShape // Add this parameter
          },
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      
      if (!response.data.routes || response.data.routes.length === 0) {
        Alert.alert('No Route Found', 'Unable to generate a route near your location.');
        setIsGeneratingRoute(false);
        return;
      }
      
      const encodedPolyline = response.data.routes[0].overview_polyline.points;
      const decodedPoints = decodePolyline(encodedPolyline);
      
      setRoute(decodedPoints);
      setIsRoutePlanned(true);
      
      // Fit map to show the entire route
      if (mapRef.current && decodedPoints.length > 0) {
        mapRef.current.fitToCoordinates(decodedPoints, {
          edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
          animated: true,
        });
      }
      
    } catch (error: any) {
      console.error('Error generating route:', error);
      
      // More specific error handling
      if (error.response) {
        // Server responded with an error
        console.log('Server error:', error.response.data);
        if (error.response.status === 401) {
          Alert.alert('Session Expired', 'Please sign in again to continue');
        } else {
          Alert.alert('Server Error', 'There was a problem generating your route. Please try again later.');
        }
      } else if (error.request) {
        // Request was made but no response
        Alert.alert('Network Error', 'Unable to connect to the server. Please check your internet connection.');
      } else {
        // Other errors
        Alert.alert('Error', 'Failed to generate a route. Please try again.');
      }
    } finally {
      setIsGeneratingRoute(false);
    }
  };

  // Decode Google Maps polyline
  const decodePolyline = (encoded: string): { latitude: number; longitude: number }[] => {
    let points: { latitude: number; longitude: number }[] = [];
    let index = 0, len = encoded.length;
    let lat = 0, lng = 0;

    while (index < len) {
      let b, shift = 0, result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
      lng += dlng;

      points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
    }
    return points;
  };

  // Start running with the planned route
  const startRunWithRoute = () => {
    navigation.navigate('RunningSessionScreen', { 
      plannedRoute: route, 
      goalDistance: parseFloat(goalDistance)
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Plan Your Run</Text>
        <View style={{ width: 24 }} />
      </View>
      
      {/* Map View */}
      <View style={styles.mapContainer}>
        {location ? (
          <MapView
            ref={mapRef}
            style={styles.map}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
            initialRegion={location ? {
              latitude: location.latitude,
              longitude: location.longitude,
              latitudeDelta: 0.005,
              longitudeDelta: 0.005,
            } : {
              // Default region as fallback
              latitude: 37.7749,
              longitude: -122.4194,
              latitudeDelta: 0.0922,
              longitudeDelta: 0.0421,
            }}
            showsUserLocation
            followsUserLocation
          >
            {route.length > 0 && (
              <>
                <Polyline
                  coordinates={route}
                  strokeWidth={5}
                  strokeColor="#3D8E33"
                />
                <Marker
                  coordinate={route[0]}
                  title="Start"
                  pinColor="green"
                />
                <Marker
                  coordinate={route[route.length-1]}
                  title="End"
                  pinColor="red"
                />
              </>
            )}
          </MapView>
        ) : (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#3D8E33" />
            <Text style={{ marginTop: 10 }}>Loading map...</Text>
          </View>
        )}
      </View>
      
      {/* Goal Input */}
      <View style={styles.inputContainer}>
        <Text style={styles.inputLabel}>Distance Goal (km)</Text>
        <View style={styles.inputRow}>
          <TouchableOpacity 
            style={styles.inputButton}
            onPress={() => {
              const current = parseFloat(goalDistance);
              if (!isNaN(current) && current > 0.5) {
                setGoalDistance((current - 0.5).toFixed(1));
              }
            }}
          >
            <Icon name="minus" size={16} color="#333" />
          </TouchableOpacity>
          
          <TextInput
            style={styles.input}
            value={goalDistance}
            onChangeText={setGoalDistance}
            keyboardType="numeric"
            maxLength={4}
          />
          
          <TouchableOpacity 
            style={styles.inputButton}
            onPress={() => {
              const current = parseFloat(goalDistance);
              if (!isNaN(current) && current < 20) {
                setGoalDistance((current + 0.5).toFixed(1));
              }
            }}
          >
            <Icon name="plus" size={16} color="#333" />
          </TouchableOpacity>
        </View>
        <View style={styles.optionRow}>
          <Text style={styles.optionLabel}>Return to Start</Text>
          <TouchableOpacity 
            style={[styles.toggleContainer, isLoopRoute ? styles.toggleActive : {}]}
            onPress={() => setIsLoopRoute(!isLoopRoute)}
          >
            <View style={[styles.toggleHandle, isLoopRoute ? styles.toggleHandleActive : {}]} />
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={styles.generateButton} 
          onPress={generateRoute}
          disabled={isGeneratingRoute}
        >
          {isGeneratingRoute ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Icon name="map-marked-alt" size={20} color="#fff" style={styles.buttonIcon} />
              <Text style={styles.buttonText}>Generate Route</Text>
            </>
          )}
        </TouchableOpacity>
        
        {isRoutePlanned && (
          <TouchableOpacity 
            style={styles.startButton}
            onPress={startRunWithRoute}
          >
            <Icon name="play" size={20} color="#fff" style={styles.buttonIcon} />
            <Text style={styles.buttonText}>Start Running This Route</Text>
          </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  mapContainer: {
    flex: 1,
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
  inputContainer: {
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderTopWidth: 1,
    borderColor: '#e0e0e0',
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 18,
    width: 80,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  inputButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContainer: {
    padding: 16,
    backgroundColor: '#fff',
  },
  generateButton: {
    backgroundColor: '#3D8E33',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 12,
  },
  startButton: {
    backgroundColor: '#2E7D32',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
    optionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 16,
    },
    optionLabel: {
        fontSize: 16,
        color: '#333',
    },
    toggleContainer: {
        width: 50,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#ddd',
        padding: 2,
        justifyContent: 'center',    
    },
    toggleActive: {
        backgroundColor: '#3D8E33', 
    },
    toggleHandle: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 2,
    },
    toggleHandleActive: {
        transform: [{ translateX: 20 }], // Move to the right when active
    },
});

export default GoalRunScreen;