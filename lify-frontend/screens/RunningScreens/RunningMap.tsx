import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, Alert } from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import axios from 'axios';
import * as Location from 'expo-location';
import Icon from 'react-native-vector-icons/FontAwesome';
import { auth } from '../../firebaseConfig'; // Add this import at the top

const RunningMap = ({ navigation }: { navigation: any }) => {
  const [region, setRegion] = useState<Region | null>(null);
  const [route, setRoute] = useState<{ latitude: number; longitude: number }[]>([]);
  const [goal] = useState(5); // Default goal in km

  useEffect(() => {
    const getLocation = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Allow location access to use this feature.');
        return;
      }
      let currentLocation = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = currentLocation.coords;
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      fetchRoute(latitude, longitude);
    };
    getLocation();
  }, []);

  const fetchRoute = async (lat: number, lng: number) => {
    try {
      // Get the Firebase auth token
      const token = await auth.currentUser?.getIdToken();
      
      if (!token) {
        Alert.alert('Authentication Error', 'Please sign in again.');
        return;
      }
      
      const response = await axios.get('https://lify-app-production.up.railway.app/api/run-google/google-route', {
        params: { goal, lat, lng },
        headers: {
          Authorization: `Bearer ${token}` // Add the token to the request headers
        }
      });

      if (!response.data.routes || response.data.routes.length === 0) {
        Alert.alert('No Route Found', 'Unable to generate a route near your location.');
        return;
      }

      const encodedPolyline = response.data.routes[0].overview_polyline.points;
      const decodedPoints = decodePolyline(encodedPolyline);
      setRoute(decodedPoints);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('Error fetching route:', error.response?.data || error.message);
      } else {
        console.error('Error fetching route:', error);
      }
      Alert.alert('Error', 'Failed to fetch route');
    }
  };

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

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {region ? (
          <MapView style={styles.map} region={region}>
            <Marker coordinate={region} title="Start Point" />
            {route.length > 0 && (
              <Polyline coordinates={route} strokeWidth={4} strokeColor="#3D8E33" />
            )}
          </MapView>
        ) : (
          <Text>Loading map...</Text>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
});

export default RunningMap;
