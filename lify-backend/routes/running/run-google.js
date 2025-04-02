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
      
      // Apply a scale factor to compensate for street patterns
      // When we request a 5km route, we might need to set waypoints at 4km total to get ~5km with real streets
      const scaleFactor = 0.8;
      const adjustedDistance = goalDistanceMeters * scaleFactor;
      
      // Generate waypoints based on requested shape
      switch(shape) {
        case "figure8":
          // Create a figure-8 shape
          waypoints = generateFigure8Waypoints(startLat, startLng, adjustedDistance, randomBearing);
          break;
          
        case "lollipop":
          // Create a lollipop shape (straight out then loop back)
          waypoints = generateLollipopWaypoints(startLat, startLng, adjustedDistance, randomBearing);
          break;
          
        case "circle":
        default:
          // Create a more natural circular route with more waypoints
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
      waypoints = `optimize:true|${destination.latitude},${destination.longitude}`;
    }
    
    const directionsUrl = 'https://maps.googleapis.com/maps/api/directions/json';
    const params = {
      origin,
      destination: destinationStr,
      waypoints,
      mode: 'walking',
      alternatives: true,
      avoid: 'highways, ferries',
      optimize: true,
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
  // Reduce number of waypoints - fewer points means smoother routes
  const numPoints = 4; // Reduced from 6
  const points = [];
  
  // Increase radius slightly for smoother turns
  const radius = distance / (2 * Math.PI) * 1.1; 
  
  for (let i = 1; i <= numPoints; i++) {
    const bearing = (startBearing + (i * (360 / numPoints))) % 360;
    const point = geolib.computeDestinationPoint(
      { latitude: startLat, longitude: startLng },
      radius,
      bearing
    );
    points.push(`${point.latitude},${point.longitude}`);
  }
  
  return `optimize:true|${points.join('|')}`;
}

// Helper function to generate figure-8 waypoints
function generateFigure8Waypoints(startLat, startLng, distance, startBearing) {
  // Only use 4 points total for a smoother figure-8
  const points = [];
  
  // Make the centers further apart for a clearer figure-8
  const firstCenter = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    distance / 3.5, // Increased from distance/4
    startBearing
  );
  
  const secondCenter = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    distance / 3.5, // Increased from distance/4
    (startBearing + 180) % 360
  );
  
  // Just two points for each loop
  for (let i = 0; i < 2; i++) {
    const bearing = (startBearing + (i * 180)) % 360;
    const point = geolib.computeDestinationPoint(
      { latitude: firstCenter.latitude, longitude: firstCenter.longitude },
      distance / 5,
      bearing
    );
    points.push(`${point.latitude},${point.longitude}`);
  }
  
  for (let i = 0; i < 2; i++) {
    const bearing = (startBearing + 90 + (i * 180)) % 360;
    const point = geolib.computeDestinationPoint(
      { latitude: secondCenter.latitude, longitude: secondCenter.longitude },
      distance / 5,
      bearing
    );
    points.push(`${point.latitude},${point.longitude}`);
  }
  
  return `optimize:true|${points.join('|')}`;
}

// Helper function to generate lollipop waypoints
function generateLollipopWaypoints(startLat, startLng, distance, startBearing) {
  const points = [];
  
  // Make stick slightly longer
  const stickEnd = geolib.computeDestinationPoint(
    { latitude: startLat, longitude: startLng },
    distance / 1.8, // Changed from distance/2
    startBearing
  );
  points.push(`${stickEnd.latitude},${stickEnd.longitude}`);
  
  // Smoother loop with just 2 additional points
  for (let i = 1; i <= 2; i++) {
    const loopBearing = (startBearing + 90 + (i * 180)) % 360;
    const point = geolib.computeDestinationPoint(
      { latitude: stickEnd.latitude, longitude: stickEnd.longitude },
      distance / 5, // Slightly larger loop
      loopBearing
    );
    points.push(`${point.latitude},${point.longitude}`);
  }
  
  return `optimize:true|${points.join('|')}`;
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
