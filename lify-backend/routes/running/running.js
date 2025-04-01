const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const db = getFirestore();

// Middleware to extract user ID
const extractUserId = (req, res, next) => {
  if (!req.user || !req.user.uid) {
    return res.status(401).json({ error: 'User not authenticated.' });
  }
  req.userId = req.user.uid;
  next();
};

router.use(extractUserId);

// POST /api/running/activity - Create a new running activity
router.post('/activity', async (req, res) => {
  try {
    const uid = req.userId;
    const { distance, duration, averagePace, calories, startTime, endTime, gpsTrace } = req.body;
  
    // Validate required fields
    if (!distance || !duration || !startTime || !endTime) {
      return res.status(400).json({ error: 'distance, duration, startTime, and endTime are required.' });
    }
  
    const runData = {
      distance: parseFloat(distance),
      duration: parseInt(duration),
      averagePace: averagePace ? parseFloat(averagePace) : null,
      calories: calories ? parseInt(calories) : null,
      startTime,
      endTime,
      gpsTrace: Array.isArray(gpsTrace) ? gpsTrace : [],
      createdAt: new Date().toISOString()
    };
    
    // Store the run activity in a different collection than workout sessions
    const runRef = db.collection('users').doc(uid).collection('runningActivities').doc();
    await runRef.set(runData);
    
    res.status(201).json({ 
      id: runRef.id,
      message: 'Running activity saved successfully'
    });
  } catch (error) {
    console.error('Error saving running activity:', error);
    res.status(500).json({ error: 'Failed to save running activity' });
  }
});

// GET /api/running/activities - Get all running activities
router.get('/activities', async (req, res) => {
  try {
    const uid = req.userId;
    
    const activitiesSnapshot = await db
      .collection('users')
      .doc(uid)
      .collection('runningActivities')
      .orderBy('createdAt', 'desc')
      .get();
    
    const activities = [];
    activitiesSnapshot.forEach(doc => {
      activities.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    res.status(200).json(activities);
  } catch (error) {
    console.error('Error fetching running activities:', error);
    res.status(500).json({ error: 'Failed to fetch running activities' });
  }
});

// GET /api/running/activity/:activityId - Get a specific running activity
router.get('/activity/:activityId', async (req, res) => {
  try {
    const uid = req.userId;
    const { activityId } = req.params;
    
    const activityDoc = await db
      .collection('users')
      .doc(uid)
      .collection('runningActivities')
      .doc(activityId)
      .get();
    
    if (!activityDoc.exists) {
      return res.status(404).json({ error: 'Running activity not found' });
    }
    
    res.status(200).json({
      id: activityDoc.id,
      ...activityDoc.data()
    });
  } catch (error) {
    console.error('Error fetching running activity:', error);
    res.status(500).json({ error: 'Failed to fetch running activity' });
  }
});

module.exports = router;
