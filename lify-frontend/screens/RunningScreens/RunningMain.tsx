import React, { useEffect, useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import axios from 'axios';
import * as Location from 'expo-location';
import Icon from 'react-native-vector-icons/FontAwesome';

const RunningMain = ({ navigation }: { navigation: any }) => {
  const [region, setRegion] = useState<Region | null>(null);
  const [route, setRoute] = useState<{ latitude: number; longitude: number }[]>([]);
  const [goal] = useState(5); // Default goal in km

  useEffect(() => {
    const getLocation = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert("Permission Denied", "Allow location access to use this feature.");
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
      // Replace with your actual backend URL if needed
      const response = await axios.get(`/running/google-route`, {
        params: { goal, lat, lng },
      });
      // Assuming the backend returns an overview_polyline.points from Google Directions API
      const encodedPolyline = response.data.routes[0].overview_polyline.points;
      const decodedPoints = decodePolyline(encodedPolyline);
      setRoute(decodedPoints); // decodedPoints is an array of { latitude, longitude }
    } catch (error) {
      Alert.alert("Error", "Failed to fetch route");
      console.error(error);
    }
  };

  // Decode a polyline string into an array of coordinates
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
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Main')}>
        <Icon name="arrow-left" size={30} color="#3D8E33" />
      </TouchableOpacity>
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
    backgroundColor: "#FFFFFF",
  },
  backButton: {
    position: "absolute",
    top: 70,
    left: 30,
    zIndex: 1,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
});

export default RunningMain;
