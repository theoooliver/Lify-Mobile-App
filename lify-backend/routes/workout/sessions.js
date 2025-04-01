const express = require('express');
const router = express.Router();
const { getFirestore } = require('firebase-admin/firestore');
const db = getFirestore();

// Middleware to extract user ID from the request
const extractUserId = (req, res, next) => {
  const user = req.user;
  if (!user || !user.uid) {
    return res.status(401).json({ error: 'User not authenticated' });
  }
  req.userId = user.uid;
  next();
};

// Apply the middleware to all routes
router.use(extractUserId);

// Create a workout session
router.post('/:workoutId/session', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;

    const sessionData = {
      workoutId,
      userId: uid,
      startTime: new Date().toISOString(),
      status: 'in-progress', // Default status
    };

    const sessionRef = await db
      .collection('users')
      .doc(uid)
      .collection('workoutSessions')
      .add(sessionData);

    res.status(201).json({ message: 'Workout session started.', sessionId: sessionRef.id, data: sessionData });
  } catch (error) {
    console.error('Error creating workout session:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a workout session
router.put('/session/:sessionId', async (req, res) => {
  try {
    const uid = req.userId;
    const { sessionId } = req.params;
    const updateData = req.body; // e.g., { status: 'completed', endTime: '...' }

    const sessionRef = db
      .collection('users')
      .doc(uid)
      .collection('workoutSessions')
      .doc(sessionId);

    const sessionDoc = await sessionRef.get();
    if (!sessionDoc.exists) {
      return res.status(404).json({ error: 'Workout session not found.' });
    }

    await sessionRef.update(updateData);

    res.status(200).json({ message: 'Workout session updated successfully.' });
  } catch (error) {
    console.error('Error updating workout session:', error);
    res.status(500).json({ error: error.message });
  }
});

// End a workout session
router.put('/session/:sessionId/end', async (req, res) => {
  try {
    const uid = req.userId;
    const { sessionId } = req.params;
    const { status } = req.body; // 'completed' or 'discarded'

    if (!['completed', 'discarded'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be "completed" or "discarded".' });
    }

    const sessionRef = db
      .collection('users')
      .doc(uid)
      .collection('workoutSessions')
      .doc(sessionId);

    const sessionDoc = await sessionRef.get();
    if (!sessionDoc.exists) {
      return res.status(404).json({ error: 'Workout session not found.' });
    }

    const sessionData = sessionDoc.data();
    const endTime = new Date().toISOString();
    const duration = new Date(endTime).getTime() - new Date(sessionData.startTime).getTime();

    await sessionRef.update({
      status,
      endTime,
      duration, // Duration in milliseconds
    });

    res.status(200).json({ message: `Workout session ${status} successfully.`, duration });
  } catch (error) {
    console.error('Error ending workout session:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all workout sessions for a user
router.get('/sessions', async (req, res) => {
  try {
    const uid = req.userId;

    const snapshot = await db
      .collection('users')
      .doc(uid)
      .collection('workoutSessions')
      .orderBy('startTime', 'desc')
      .get();

    const sessions = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    res.status(200).json(sessions);
  } catch (error) {
    console.error('Error fetching workout sessions:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get the last completed workout session for a specific workout
router.get('/last-completed/:workoutId', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;

    // Query the most recent completed session for this workout
    const snapshot = await db
      .collection('users')
      .doc(uid)
      .collection('workoutSessions')
      .where('workoutId', '==', workoutId)
      .where('status', '==', 'completed')
      .orderBy('completedAt', 'desc')
      .limit(1)
      .get();

    if (snapshot.empty) {
      return res.status(404).json({ message: 'No completed sessions found for this workout' });
    }

    const sessionData = snapshot.docs[0].data();
    
    res.status(200).json({
      id: snapshot.docs[0].id,
      ...sessionData
    });
  } catch (error) {
    console.error('Error fetching last completed session:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;