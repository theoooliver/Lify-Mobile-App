// routes/run-google.js
const express = require('express');
const router = express.Router();
const axios = require('axios');
const geolib = require('geolib');
const admin = require('../../config/firebase');
const db = admin.firestore();

// Get API key from environment variables
const googleMapsApiKey = "AIzaSyAJ7t-i3cGFwmhdrZkKBw0eUZ2LVshZQyY";

// Middleware to extract user ID from the request
const extractUserId = (req, res, next) => {
  if (!req.user || !req.user.uid) {
    return res.status(401).json({ error: 'User not authenticated.' });
  }
  req.userId = req.user.uid;
  next();
};

router.use(extractUserId);

// Add a middleware to check if API key is configured
router.use((req, res, next) => {
  if (!googleMapsApiKey) {
    return res.status(500).json({ error: 'Google Maps API key not configured' });
  }
  next();
});

/**
 * GET /api/run-google/google-route?goal=5&lat=40.7128&lng=-74.0060
 * Generates an out-and-back running route using Google Maps Directions API.
 */
router.get('/google-route', async (req, res) => {
  try {
    const { goal, lat, lng, loop = "true" } = req.query;
    const isLoop = loop === "true";
    if (!goal || !lat || !lng) {
      return res.status(400).json({ error: 'Missing required parameters: goal, lat, and lng' });
    }
    
    const goalKm = parseFloat(goal);
    const startLat = parseFloat(lat);
    const startLng = parseFloat(lng);
    if (isNaN(goalKm) || isNaN(startLat) || isNaN(startLng)) {
      return res.status(400).json({ error: 'Invalid goal, lat, or lng values' });
    }
    
    // Generate a random bearing for route variety (instead of always using 90/east)
    const randomBearing = Math.floor(Math.random() * 360);
    
    // Calculate a destination point using geolib
    const goalDistanceMeters = goalKm * 1000;
    const destination = geolib.computeDestinationPoint(
      { latitude: startLat, longitude: startLng },
      goalDistanceMeters / 2,  // half the goal distance for out-and-back
      randomBearing            // random direction for variety
    );
    
    const destLat = destination.latitude;
    const destLng = destination.longitude;
    
    // Prepare parameters for Google Directions API
    const origin = `${startLat},${startLng}`;
    const destinationStr = isLoop ? origin : `${destLat},${destLng}`;
    let waypoints = '';
    
    if (isLoop) {
      // Create multiple waypoints in a circle to force a loop route
      const waypoint1 = geolib.computeDestinationPoint(
        { latitude: startLat, longitude: startLng },
        goalDistanceMeters / 3,  // 1/3 of the goal distance
        (randomBearing + 90) % 360  // 90 degrees from original bearing (clockwise)
      );
      
      const waypoint2 = geolib.computeDestinationPoint(
        { latitude: startLat, longitude: startLng },
        goalDistanceMeters / 3,  // 1/3 of the goal distance
        (randomBearing + 180) % 360  // opposite direction
      );
      
      const waypoint3 = geolib.computeDestinationPoint(
        { latitude: startLat, longitude: startLng },
        goalDistanceMeters / 3,  // 1/3 of the goal distance
        (randomBearing + 270) % 360  // 270 degrees from original bearing (counterclockwise)
      );
      
      waypoints = `optimize:true|${waypoint1.latitude},${waypoint1.longitude}|${waypoint2.latitude},${waypoint2.longitude}|${waypoint3.latitude},${waypoint3.longitude}`;
    } else {
      waypoints = `optimize:true|${destLat},${destLng}`;
    }
    
    const directionsUrl = 'https://maps.googleapis.com/maps/api/directions/json';
    const params = {
      origin,
      destination: destinationStr,
      waypoints,
      mode: 'walking',       // "walking" mode works for running routes
      alternatives: true,    // Get alternative routes when possible
      avoid: 'highways',     // Avoid highways for better running experience 
      key: googleMapsApiKey,
    };
    
    const response = await axios.get(directionsUrl, { params });
    
    if (response.data.status !== "OK") {
      return res.status(500).json({ error: `Google Directions API error: ${response.data.status}` });
    }
    
    // Validate if route distance matches requested goal
    if (response.data.routes && response.data.routes.length > 0) {
      const routeDistanceMeters = response.data.routes[0].legs.reduce(
        (total, leg) => total + leg.distance.value, 0
      );
      const routeDistanceKm = routeDistanceMeters / 1000;
      
      console.log(`Route distance: ${routeDistanceKm.toFixed(2)}km, Goal: ${goalKm}km`);
      
      // If route is significantly different from goal
      if (Math.abs(routeDistanceKm - goalKm) > goalKm * 0.3) {
        console.log(`Warning: Route distance (${routeDistanceKm.toFixed(2)}km) differs from goal (${goalKm}km)`);
        // Add warning to response (client can display this if needed)
        response.data.warning = `Route distance (${routeDistanceKm.toFixed(2)}km) differs from requested goal (${goalKm}km)`;
      }
    }
    
    res.status(200).json(response.data);
  } catch (error) {
    console.error("Error generating Google route:", error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to generate route' });
  }
});

/**
 * GET /api/run-google/geocode?address=Central Park
 * Converts an address to coordinates using Google Maps Geocoding API.
 */
router.get('/geocode', async (req, res) => {
  try {
    const { address } = req.query;
    
    if (!address) {
      return res.status(400).json({ error: 'Address parameter is required' });
    }
    
    const geocodeUrl = 'https://maps.googleapis.com/maps/api/geocode/json';
    const params = {
      address,
      key: googleMapsApiKey
    };
    
    const response = await axios.get(geocodeUrl, { params });
    
    if (response.data.status !== "OK" || !response.data.results[0]) {
      return res.status(404).json({ error: 'Address not found' });
    }
    
    const location = response.data.results[0].geometry.location;
    
    res.status(200).json({
      lat: location.lat,
      lng: location.lng,
      formattedAddress: response.data.results[0].formatted_address
    });
  } catch (error) {
    console.error('Error geocoding address:', error);
    res.status(500).json({ error: 'Failed to geocode address' });
  }
});

module.exports = router;
