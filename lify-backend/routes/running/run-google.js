// routes/run-google.js
const express = require('express');
const router = express.Router();
const admin = require('../../config/firebase');
const db = admin.firestore();
const axios = require('axios');

// Middleware to extract user ID from request
const extractUserId = (req, res, next) => {
  if (!req.user || !req.user.uid) {
    return res.status(401).json({ error: 'User not authenticated.' });
  }
  req.userId = req.user.uid;
  next();
};

router.use(extractUserId);

/**
 * GET /api/running/google-route?goal=5&lat=40.7128&lng=-74.0060
 * Generates an out-and-back running route using Google Maps Directions API.
 */
router.get('/google-route', async (req, res) => {
  try {
    const { goal, lat, lng } = req.query;
    if (!goal || !lat || !lng) {
      return res.status(400).json({ error: 'goal, lat, and lng are required' });
    }
  
    // Parse and validate input parameters.
    const goalKm = parseFloat(goal);
    const startLat = parseFloat(lat);
    const startLng = parseFloat(lng);
    if (isNaN(goalKm) || isNaN(startLat) || isNaN(startLng)) {
      return res.status(400).json({ error: 'Invalid goal, lat, or lng values' });
    }
  
    // For a simple out-and-back route, we'll compute a rough midpoint.
    // This is a rough calculation: 1 degree of longitude is approximately 111 km at the equator.
    const halfDistanceKm = goalKm / 2;
    const degreeOffset = halfDistanceKm / 111;
    // For simplicity, we shift the longitude eastward by the offset.
    const midLng = startLng + degreeOffset;
    const midLat = startLat; // Keep latitude the same.
  
    // For an out-and-back route, origin and destination are the same.
    const origin = `${startLat},${startLng}`;
    const destination = origin;
    // We'll use the midpoint as a waypoint.
    const waypoint = `${midLat},${midLng}`;
  
    // Retrieve the Google Maps API key from environment variables.
    const googleMapsKey = "AIzaSyCLqb5MJFvEMJiUZgUhroYzN9qWWwILE80";
    if (!googleMapsKey) {
      return res.status(500).json({ error: 'Google Maps API key not configured' });
    }
  
    // Build the Google Directions API request.
    // Mode is set to 'walking' (works well for a running route).
    const directionsUrl = `https://maps.googleapis.com/maps/api/directions/json`;
    const params = {
      origin,
      destination,
      waypoints: waypoint, // You can include additional waypoints if needed.
      mode: 'walking',
      key: googleMapsKey,
    };
  
    const response = await axios.get(directionsUrl, { params });
  
    if (response.data.status !== "OK") {
      return res.status(500).json({ error: `Google Directions API error: ${response.data.status}` });
    }
  
    // Return the full response from Google.
    res.status(200).json(response.data);
  } catch (error) {
    console.error("Error generating Google route:", error.response?.data || error.message);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
