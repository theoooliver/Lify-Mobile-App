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
 * GET /api/run-google/google-route?goal=5&lat=40.7128&lng=-74.0060&loop=true&shape=circle
 * Generates a running route using Google Maps Directions API.
 */
router.get('/google-route', async (req, res) => {
  try {
    const { goal, lat, lng, loop = "true", shape = "circle" } = req.query;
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
    
    // Generate a random bearing for route variety
    const randomBearing = Math.floor(Math.random() * 360);
    
    // Calculate a destination point using geolib
    const goalDistanceMeters = goalKm * 1000;
    
    // Prepare parameters for Google Directions API
    const origin = `${startLat},${startLng}`;
    let destinationStr, waypoints;
    
    if (isLoop) {
      // Loop route (returns to starting point)
      destinationStr = origin;
      
      // Apply a different scale factor based on shape
      let scaleFactor;
      switch(shape) {
        case "figure8":
          scaleFactor = 0.6; // Figure-8s need more compensation
          break;
        case "lollipop":
          scaleFactor = 0.7; // Lollipops are more predictable
          break;
        case "circle":
        default:
          scaleFactor = 0.65; // Circles need moderate compensation
          break;
      }
      
      const adjustedDistance = goalDistanceMeters * scaleFactor;
      
      // Generate waypoints based on requested shape
      switch(shape) {
        case "figure8":
          waypoints = generateFigure8Waypoints(startLat, startLng, adjustedDistance, randomBearing);
          break;
        case "lollipop":
          waypoints = generateLollipopWaypoints(startLat, startLng, adjustedDistance, randomBearing);
          break;
        case "circle":
        default:
          waypoints = generateCircleWaypoints(startLat, startLng, adjustedDistance, randomBearing);
          break;
      }
    } else {
      // Out-and-back route
      const destination = geolib.computeDestinationPoint(
        { latitude: startLat, longitude: startLng },
        goalDistanceMeters / 2,
        randomBearing
      );
      destinationStr = origin; // Return to start
      waypoints = `${destination.latitude},${destination.longitude}`;
    }
    
    const directionsUrl = 'https://maps.googleapis.com/maps/api/directions/json';
    const params = {
      origin,
      destination: destinationStr,
      waypoints,
      mode: 'walking',
      alternatives: true,
      avoid: 'highways,ferries', // Remove space between values
      units: 'metric',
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
      response.data.actualDistance = routeDistanceKm;
      
      // If route is significantly different from goal
      if (Math.abs(routeDistanceKm - goalKm) > goalKm * 0.3) {
        console.log(`Warning: Route distance (${routeDistanceKm.toFixed(2)}km) differs from goal (${goalKm}km)`);
        response.data.warning = `Route distance (${routeDistanceKm.toFixed(2)}km) differs from requested goal (${goalKm}km)`;
      }
    }
    
    res.status(200).json(response.data);
  } catch (error) {
    console.error("Error generating Google route:", error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to generate route' });
  }
});

// Helper function to generate circle waypoints
function generateCircleWaypoints(startLat, startLng, distance, startBearing) {
  // Use more points but place them more naturally
  const numPoints = 3; // Just 3 points is often enough
  const points = [];
  
  // Create points for a more natural running loop
  const radius = distance / (2 * Math.PI);
  
  // First point - ahead on bearing
  const point1 = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    radius,
    startBearing
  );
  points.push(`${point1.latitude},${point1.longitude}`);
  
  // Second point - roughly 120 degrees clockwise
  const point2 = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    radius,
    (startBearing + 120) % 360
  );
  points.push(`${point2.latitude},${point2.longitude}`);
  
  // Third point - roughly 240 degrees clockwise
  const point3 = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    radius,
    (startBearing + 240) % 360
  );
  points.push(`${point3.latitude},${point3.longitude}`);
  
  return points.join('|'); // Remove optimize:true prefix
}

// Helper function to generate figure-8 waypoints
function generateFigure8Waypoints(startLat, startLng, distance, startBearing) {
  // Create a more practical figure-8 with just 3 points
  const points = [];
  
  // First point - ahead on bearing (1/3 of distance)
  const point1 = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    distance / 3,
    startBearing
  );
  points.push(`${point1.latitude},${point1.longitude}`);
  
  // Second point - back past the start (creates the cross)
  const point2 = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    distance / 3,
    (startBearing + 180) % 360
  );
  points.push(`${point2.latitude},${point2.longitude}`);
  
  // Third point - perpendicular to create the second loop
  const point3 = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    distance / 3,
    (startBearing + 90) % 360
  );
  points.push(`${point3.latitude},${point3.longitude}`);
  
  return points.join('|'); // Remove optimize:true prefix
}

// Helper function to generate lollipop waypoints
function generateLollipopWaypoints(startLat, startLng, distance, startBearing) {
  const points = [];
  
  // Straighter out-and-back with small loop
  // Main point - the end of the stick
  const endpoint = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    distance / 2, // Half the distance out
    startBearing
  );
  points.push(`${endpoint.latitude},${endpoint.longitude}`);
  
  // Side point - to create a small loop
  const sidepoint = geolib.computeDestinationPoint(
    { latitude: endpoint.latitude, longitude: endpoint.longitude },
    distance / 6, // Small loop
    (startBearing + 90) % 360
  );
  points.push(`${sidepoint.latitude},${sidepoint.longitude}`);
  
  return points.join('|'); // Remove optimize:true prefix
}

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
