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
    const { status, exerciseProgress, totalTime } = req.body;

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
    const duration = totalTime || (new Date(endTime).getTime() - new Date(sessionData.startTime).getTime());

    // Create the update object - remove completedAt
    const updateData = {
      status,
      endTime,
      duration
    };

    // Store exercise progress if provided and status is completed
    if (status === 'completed' && exerciseProgress) {
      updateData.exerciseProgress = exerciseProgress;
    }

    await sessionRef.update(updateData);

    res.status(200).json({ 
      message: `Workout session ${status} successfully.`, 
      duration,
      sessionId
    });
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

    console.log(`[DIAGNOSTIC] Endpoint called with workoutId: ${workoutId}, user: ${uid}`);

    // Validate workoutId
    if (!workoutId || typeof workoutId !== 'string') {
      console.log('Invalid workoutId provided:', workoutId);
      return res.status(400).json({ message: 'Invalid workout ID' });
    }

    // Add a try block specifically for the Firestore query
    try {
      // Super simple and direct approach
      const sessionsRef = db.collection('users').doc(uid).collection('workoutSessions');
      
      // First, verify the collection exists and is accessible
      const collectionTest = await sessionsRef.limit(1).get();
      console.log(`[DIAGNOSTIC] Collection access test: ${collectionTest.size} documents found`);
      
      // Get all sessions (with safety limit)
      const snapshot = await sessionsRef.limit(100).get();
      
      if (snapshot.empty) {
        console.log('[DIAGNOSTIC] No sessions found for user', uid);
        return res.status(404).json({ message: 'No workout sessions found' });
      }
      
      console.log(`[DIAGNOSTIC] Found ${snapshot.size} total sessions`);
      
      // Use a safer approach to finding the most recent session
      let mostRecentSession = null;
      let mostRecentTime = 0;
      let matchingSessionsCount = 0;
      
      snapshot.forEach(doc => {
        try {
          const session = doc.data() || {};
          const sessionId = doc.id;
          
          // Safely compare strings, handling potential undefined values
          const sessionWorkoutId = String(session.workoutId || '');
          const requestedWorkoutId = String(workoutId);
          
          if (sessionWorkoutId === requestedWorkoutId && session.status === 'completed') {
            matchingSessionsCount++;
            console.log(`[DIAGNOSTIC] Found matching session: ${sessionId}`);
            
            // Use endTime instead of completedAt for timestamp
            let timestamp = 0;
            try {
              if (session.endTime) {
                timestamp = new Date(session.endTime).getTime(); 
              } else if (session.startTime) {
                timestamp = new Date(session.startTime).getTime();
              }
            } catch (dateError) {
              console.error(`[DIAGNOSTIC] Date parsing error for session ${sessionId}:`, dateError);
              timestamp = 0;
            }
            
            if (timestamp > 0 && timestamp > mostRecentTime) {
              mostRecentTime = timestamp;
              mostRecentSession = {
                id: sessionId,
                // Only include essential fields with safe defaults
                workoutId: session.workoutId || workoutId,
                exerciseProgress: Array.isArray(session.exerciseProgress) ? session.exerciseProgress : [],
                endTime: session.endTime || new Date().toISOString(),
                duration: session.duration || 0,
                status: session.status || 'completed'
              };
            }
          }
        } catch (sessionError) {
          // Skip problematic documents
          console.error(`[DIAGNOSTIC] Error processing session ${doc.id}:`, sessionError);
        }
      });
      
      console.log(`[DIAGNOSTIC] Found ${matchingSessionsCount} matching completed sessions`);
      
      if (mostRecentSession) {
        console.log(`[DIAGNOSTIC] Returning most recent session: ${mostRecentSession.id}`);
        return res.status(200).json(mostRecentSession);
      } else {
        console.log(`[DIAGNOSTIC] No suitable completed sessions found for workout ${workoutId}`);
        return res.status(404).json({ message: 'No completed sessions found for this workout' });
      }
    } catch (firestoreError) {
      console.error('[DIAGNOSTIC] Firestore error:', firestoreError);
      return res.status(500).json({ 
        error: 'Database error occurred', 
        details: firestoreError.message 
      });
    }
  } catch (generalError) {
    console.error('[DIAGNOSTIC] General error in endpoint:', generalError);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Simple diagnostic endpoint for testing
router.get('/diagnostic/:workoutId', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;
    
    console.log(`Diagnostic endpoint called for workout: ${workoutId}, user: ${uid}`);
    
    // Return simple response to verify endpoint is working
    res.status(200).json({ 
      status: 'success',
      message: 'Diagnostic endpoint working correctly',
      userId: uid,
      workoutId: workoutId,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in diagnostic endpoint:', error);
    res.status(500).json({ error: 'Diagnostic error occurred' });
  }
});

module.exports = router;