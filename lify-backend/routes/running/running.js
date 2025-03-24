const express = require('express');
const router = express.Router();
const admin = require('../../config/firebase');
const db = admin.firestore();
const axios = require('axios');


const extractUserId = (req, res, next)  => {
    if(!req.user || !req.user.uid) { 
        return res.status(401).json({error: 'User not authenticated.'});
    }
    req.userId = req.user.uid;
    next();
};

router.use(extractUserId);


// register a running session 
router.post('/session', async (req, res) => {
    const uid = req.userId;
    const { distance, duration, averagePace, calories, startTime, endTime, gpsTrace } = req.body;
  
    // Validate required fields
    if (!distance || !duration || !startTime || !endTime) {
      return res.status(400).json({ error: 'distance, duration, startTime, and endTime are required.' });
    }
  
    const sessionData = {
      distance,
      duration,
      averagePace: averagePace || null,
      calories: calories || null,
      startTime,
      endTime,
      gpsTrace: Array.isArray(gpsTrace) ? gpsTrace : [],
      loggedAt: new Date().toISOString(),
    };
  
    try {
      const sessionRef = await db
        .collection('users')
        .doc(uid)
        .collection('runningSessions')
        .add(sessionData);
      res.status(201).json({ message: 'Running session logged successfully.', sessionId: sessionRef.id, data: sessionData });
    } catch (error) {
      console.error("Error logging running session:", error);
      res.status(500).json({ error: error.message });
    }
  });
  
  // get all running sessions
  router.get('/sessions', async (req, res) => {
    const uid = req.userId;
    try {
      const snapshot = await db
        .collection('users')
        .doc(uid)
        .collection('runningSessions')
        .orderBy('loggedAt', 'desc')
        .get();
  
      const sessions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.status(200).json(sessions);
    } catch (error) {
      console.error("Error fetching running sessions:", error);
      res.status(500).json({ error: error.message });
    }
  });
  
// Initializing the API (MapBox)

router.get('/route', async (req, res) => {
    try {
      const { goal, lat, lng } = req.query;
      if (!goal || !lat || !lng) {
        return res.status(400).json({ error: 'goal, lat, and lng are required' });
      }
  
      // Parse values and validate
      const goalKm = parseFloat(goal);
      const startLat = parseFloat(lat);
      const startLng = parseFloat(lng);
      if (isNaN(goalKm) || isNaN(startLat) || isNaN(startLng)) {
        return res.status(400).json({ error: 'Invalid goal, lat, or lng values' });
      }
  
      // Calculate a rough degree offset for half the goal distance.
      // Note: 1 degree of longitude is ~111 km at the equator. This is approximate.
      const halfDistanceKm = goalKm / 2;
      const degreeOffset = halfDistanceKm / 111;
  
      // For simplicity, calculate the midpoint directly east of the start.
      const midLng = startLng + degreeOffset;
      const midLat = startLat; // no change in latitude
  
      // Construct coordinates for an out-and-back route: start -> midpoint -> start
      const coordinates = `${startLng},${startLat};${midLng},${midLat};${startLng},${startLat}`;
  
      // use token in .env later
      const mapboxToken = "pk.eyJ1IjoibGVvYnp0IiwiYSI6ImNtOG5rNTk5ajAxangycnB3YnMzMG5uZHgifQ.Chp8HC_LgkHVTgqjLjuTkA";
      if (!mapboxToken) {
        return res.status(500).json({ error: 'Mapbox API token not configured' });
      }
  
      // Call the Mapbox Directions API to generate the route.
      const directionsUrl = `https://api.mapbox.com/directions/v5/mapbox/walking/${coordinates}`;
      const response = await axios.get(directionsUrl, {
        params: {
          access_token: mapboxToken,
          geometries: "geojson",
          overview: "full",
        },
      });
  
      // Return the route data from Mapbox.
      res.status(200).json(response.data);
    } catch (error) {
      console.error("Error generating route:", error.response?.data || error.message);
      res.status(500).json({ error: error.message });
    }
  });
  



  module.exports = router;
