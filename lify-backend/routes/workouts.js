const express = require('express');
const router = express.Router();
const { getFirestore, doc, setDoc, collection, deleteDoc, writeBatch } = require('firebase-admin/firestore');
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

// Create a new workout and store exercises in a subcollection
router.post('/', async (req, res) => {
  const { name, exercises } = req.body; // exercises is an array of objects
  const userId = req.userId;

  console.log('Request payload:', req.body);

  if (!name || !Array.isArray(exercises) || exercises.length === 0) {
    return res.status(400).json({ error: 'Name and exercises are required' });
  }

  try {
    // Get a reference to the user's workouts collection
    const workoutsCollectionRef = db.collection('users').doc(userId).collection('workouts');
    const workoutRef = workoutsCollectionRef.doc(); // Auto-generate a new workout ID

    // Prepare the workout data
    const workoutData = {
      name,
      createdAt: new Date().toISOString(),
    };

    // Save the workout document
    await workoutRef.set(workoutData);

    // Save exercises as subcollection
    const exercisesCollectionRef = workoutRef.collection('exercises');
    const batch = db.batch();

    exercises.forEach((exercise) => {
      const exerciseRef = exercisesCollectionRef.doc(); // Auto-generate exercise ID
      batch.set(exerciseRef, exercise); // Add exercise to batch
    });

    await batch.commit();

    console.log('Workout created:', { id: workoutRef.id, name, exercises });
    res.status(201).json({ id: workoutRef.id, name, exercises });
  } catch (error) {
    console.error('Error creating workout:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all workouts for a user
router.get('/', async (req, res) => {
  try {
    const snapshot = await db
      .collection('users')
      .doc(req.userId)
      .collection('workouts')
      .orderBy('createdAt', 'desc')
      .get();
    
    const workouts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    res.status(200).json(workouts);
  } catch (error) {
    console.error("Error fetching workouts:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get a specific workout by ID
router.get('/:workoutId', async (req, res) => {
  try {
    const { workoutId } = req.params;
    const uid = req.userId;

    const workoutDoc = await db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .get();

    if (!workoutDoc.exists) {
      return res.status(404).json({ error: 'Workout not found' });
    }
    const workoutData = workoutDoc.data();

    const exercisesSnapshot = await db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .get();

    const exercises = exercisesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    res.status(200).json({
      id: workoutDoc.id,
      ...workoutData,
      exercises,
    });
  } catch (error) {
    console.error("Error fetching workout details:", error);
    res.status(500).json({ error: error.message });
  }
});


// Add an exercise to a workout
router.post('/:workoutId/exercises', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;
    const exercise = req.body;
    const workoutRef = db.collection('users').doc(uid).collection('workouts').doc(workoutId);

    const workoutDoc = await workoutRef.get();
    if (!workoutDoc.exists) { 
      return res.status(404).json({ error: 'Workout not found' });
    }

    const exercisesCollectionRef = workoutRef.collection('exercises');
    const newExerciseRef = await exercisesCollectionRef.add(exercise);

    res.status(201).json({ 
      message: 'Exercise added successfully.',
      exerciseId: newExerciseRef.id,
    });
  } catch (error) {
    console.error('Error adding exercise:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update an exercise in a workout
router.put('/:workoutId/exercises/:exerciseId', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId, exerciseId } = req.params;
    const updateData = req.body;

    const exerciseDocRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .doc(exerciseId);

    const docSnapshot = await exerciseDocRef.get();
    if (!docSnapshot.exists) {
      return res.status(404).json({ error: 'Exercise not found in this workout.' });
    }

    await exerciseDocRef.set(updateData, { merge: true });

    res.status(200).json({ message: 'Exercise updated successfully.' });
  } catch (error) {
    console.error('Error updating exercise:', error);
    res.status(500).json({ error: error.message });
  }
});

//Update a workout name:
router.put('/:workoutId', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;
    const { name } = req.body;

    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Invalid or missing "name" field' });
    }

    const workoutRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId);

    const workoutDoc = await workoutRef.get();
    if (!workoutDoc.exists) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    await workoutRef.update({ name });
    res.status(200).json({ message: 'Workout name updated successfully.' });
  } catch (error) {
    console.error('Error updating workout name:', error);
    res.status(500).json({ error: error.message });
  }
});

// Search Requests:
router.get('/search', async (req, res) => {
  try {
    const { query } = req.query;
    const uid = req.userId;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Invalid or missing "query" parameter' });
    }

    const snapshot = await db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .where('name', '>=', query)
      .where('name', '<=', query + '\uf8ff') // Firestore string range query
      .orderBy('name')
      .get();

    const workouts = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    res.status(200).json(workouts);
  } catch (error) {
    console.error('Error searching workouts:', error);
    res.status(500).json({ error: error.message });
  }
});

router.get('/exercises/search', async (req, res) => {
  try {
    const { query, muscleGroup } = req.query; // Get search query and optional muscleGroup
    const uid = req.userId; // Ensure your middleware sets this

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Invalid or missing "query" parameter' });
    }

    // Convert the query to lowercase for case-insensitive search
    const lowerQuery = query.toLowerCase();

    // Use collectionGroup to search across all "exercises" subcollections
    let exercisesQuery = db.collectionGroup('exercises')
      .where('name_lowercase', '>=', lowerQuery)
      .where('name_lowercase', '<=', lowerQuery + '\uf8ff')
      .orderBy('name_lowercase');

    // If muscleGroup filter is provided, add it to the query
    if (muscleGroup && typeof muscleGroup === 'string') {
      exercisesQuery = exercisesQuery.where('muscleGroup', '==', muscleGroup);
    }

    const snapshot = await exercisesQuery.get();
    const exercises = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    res.status(200).json(exercises);
  } catch (error) {
    console.error('Error searching exercises:', error);
    res.status(500).json({ error: error.message });
  }
});


// Delete an exercise from a workout
router.delete('/:workoutId/exercises/:exerciseId', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId, exerciseId } = req.params;

    const exerciseDocRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .doc(exerciseId);

    const docSnapshot = await exerciseDocRef.get();
    if (!docSnapshot.exists) {
      return res.status(404).json({ error: 'Exercise not found in this workout.' });
    }

    await exerciseDocRef.delete();

    res.status(200).json({ message: 'Exercise deleted successfully.' });
  } catch (error) {
    console.error('Error deleting exercise:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete an entire workout
router.delete('/:workoutId', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;

    const workoutRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId);

    const workoutDoc = await workoutRef.get();
    if (!workoutDoc.exists) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    const exercisesRef = workoutRef.collection('exercises');
    const exercisesSnapshot = await exercisesRef.get();
    const batch = db.batch();

    exercisesSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    await workoutRef.delete();

    res.status(200).json({ message: 'Workout and all exercises deleted successfully.' });
  } catch (error) {
    console.error('Error deleting workout:', error);
    res.status(500).json({ error: error.message });
  }
});




module.exports = router;
