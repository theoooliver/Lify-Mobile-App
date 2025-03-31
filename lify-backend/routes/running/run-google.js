// routes/run-google.js
const express = require('express');
const router = express.Router();
const axios = require('axios');
const geolib = require('geolib'); // Import geolib
const { db } = require('../../config/firebase'); // Adjust the path to your Firebase config

/**
 * GET /api/running/google-route?goal=5&lat=40.7128&lng=-74.0060
 * Generates an out-and-back running route using Google Maps Directions API.
 */
router.get('/google-route', async (req, res) => {
  const { lat, lng, goal } = req.query;

  if (!lat || !lng || !goal) {
    return res.status(400).json({ error: 'Missing required parameters: lat, lng, or goal' });
  }

  try {
    // Calculate a destination point based on the user's location and goal distance
    const goalDistanceMeters = parseFloat(goal) * 1000; // Convert goal from km to meters
    const destination = geolib.computeDestinationPoint(
      { latitude: parseFloat(lat), longitude: parseFloat(lng) },
      goalDistanceMeters / 2, // Half the distance for an out-and-back route
      90 // Bearing in degrees (e.g., 90 for east)
    );

    const destinationLat = destination.latitude;
    const destinationLng = destination.longitude;

    // Use Google Maps Directions API to generate a route
    const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
    const response = await axios.get(
      `https://maps.googleapis.com/maps/api/directions/json`,
      {
        params: {
          origin: `${lat},${lng}`,
          destination: `${destinationLat},${destinationLng}`,
          mode: 'walking', // Use walking mode for running routes
          key: googleMapsApiKey,
        },
      }
    );

    if (response.data.routes.length === 0) {
      return res.status(404).json({ error: 'No routes found' });
    }

    res.json(response.data);
  } catch (error) {
    console.error('Error fetching route from Google Maps API:', error);
    res.status(500).json({ error: 'Failed to fetch route' });
  }
});

// POST /api/running/add-run
router.post('/add-run', async (req, res) => {
  const { uid } = req.user; // User ID from the token
  const { distance, duration, route } = req.body; // Run details from the request body

  if (!distance || !duration || !route) {
    return res.status(400).json({ error: 'Missing required fields: distance, duration, or route' });
  }

  try {
    const runData = {
      distance, // Distance in kilometers
      duration, // Duration in minutes
      route, // Array of coordinates (latitude, longitude)
      createdAt: new Date().toISOString(),
    };

    // Save the run to the user's "runs" collection
    const runRef = db.collection('users').doc(uid).collection('runs').doc();
    await runRef.set(runData);

    res.status(201).json({ id: runRef.id, ...runData });
  } catch (error) {
    console.error('Error adding run:', error);
    res.status(500).json({ error: 'Failed to add run' });
  }
});

module.exports = router;
