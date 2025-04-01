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
 * GET /api/running/google-route?goal=5&lat=40.7128&lng=-74.0060
 * Generates an out-and-back running route using Google Maps Directions API.
 */
router.get('/google-route', async (req, res) => {
  try {
    const { goal, lat, lng } = req.query;
    if (!goal || !lat || !lng) {
      return res.status(400).json({ error: 'Missing required parameters: goal, lat, and lng' });
    }
    
    const goalKm = parseFloat(goal);
    const startLat = parseFloat(lat);
    const startLng = parseFloat(lng);
    if (isNaN(goalKm) || isNaN(startLat) || isNaN(startLng)) {
      return res.status(400).json({ error: 'Invalid goal, lat, or lng values' });
    }
    
    // Calculate a destination point using geolib.
    // For an out-and-back route, we compute a destination half the goal distance away.
    const goalDistanceMeters = goalKm * 1000;
    const destination = geolib.computeDestinationPoint(
      { latitude: startLat, longitude: startLng },
      goalDistanceMeters / 2,  // half the goal distance
      90                      // bearing: 90 degrees (east)
    );
    
    const destLat = destination.latitude;
    const destLng = destination.longitude;
    
    // Prepare parameters for Google Directions API.
    // For an out-and-back route, origin and destination are the same,
    // and we include the computed destination as a waypoint.
    const origin = `${startLat},${startLng}`;
    const destinationStr = origin;
    // Using optimize:true to let Google optimize the waypoint order (though we only have one)
    const waypoints = `optimize:true|${destLat},${destLng}`;
    
    const directionsUrl = 'https://maps.googleapis.com/maps/api/directions/json';
    const params = {
      origin,
      destination: destinationStr,
      waypoints,
      mode: 'walking', // "walking" mode works for running routes too
      key: googleMapsApiKey, // Use the API key here
    };
    
    const response = await axios.get(directionsUrl, { params });
    
    if (response.data.status !== "OK") {
      return res.status(500).json({ error: `Google Directions API error: ${response.data.status}` });
    }
    
    res.status(200).json(response.data);
  } catch (error) {
    console.error("Error generating Google route:", error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to generate route' });
  }
});

/**
 * POST /api/running/add-run
 * Adds a running session for the authenticated user.
 * Expected payload:
 * {
 *   "distance": <number>,      // in kilometers
 *   "duration": <number>,      // in minutes
 *   "route": [ { "latitude": number, "longitude": number }, ... ]
 * }
 */
router.post('/add-run', async (req, res) => {
  const uid = req.userId;
  const { distance, duration, route } = req.body;
  
  if (!distance || !duration || !route) {
    return res.status(400).json({ error: 'Missing required fields: distance, duration, or route' });
  }
  
  try {
    const runData = {
      distance, // kilometers
      duration, // minutes
      route,    // array of coordinate objects
      createdAt: new Date().toISOString(),
    };
    
    const runRef = db.collection('users').doc(uid).collection('runs').doc();
    await runRef.set(runData);
    
    res.status(201).json({ id: runRef.id, ...runData });
  } catch (error) {
    console.error("Error adding run:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
