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

    // Query existing workouts that have names starting with the base name
    const snapshot = await workoutsCollectionRef
      .where('name', '>=', name)
      .where('name', '<=', name + '\uf8ff')
      .get();

    let newWorkoutName;
    if (snapshot.empty) {
      // No workout with this name exists, so use the base name
      newWorkoutName = name;
    } else {
      let maxSuffix = 0;
      let baseNameExists = false;
      snapshot.docs.forEach(doc => {
        const docName = doc.data().name;
        if (docName === name) {
          baseNameExists = true;
        } else {
          // Match names like "Back (1)", "Back (2)", etc.
          const regex = new RegExp(`^${name} \\((\\d+)\\)$`);
          const match = docName.match(regex);
          if (match) {
            const suffix = parseInt(match[1], 10);
            maxSuffix = Math.max(maxSuffix, suffix);
          }
        }
      });
      // If the base name exists, we add a suffix. Otherwise, we can leave it as is.
      newWorkoutName = baseNameExists ? `${name} (${maxSuffix + 1 || 1})` : name;
    }

    // Create a new workout document with the newWorkoutName
    const workoutRef = workoutsCollectionRef.doc(); // Auto-generate a new workout ID
    const workoutData = {
      name: newWorkoutName,
      createdAt: new Date().toISOString(),
    };

    await workoutRef.set(workoutData);

    // Save exercises as a subcollection using a batch write
    const exercisesCollectionRef = workoutRef.collection('exercises');
    const batch = db.batch();

    exercises.forEach((exercise) => {
      const exerciseRef = exercisesCollectionRef.doc(); // Auto-generate exercise ID
      batch.set(exerciseRef, exercise);
    });

    await batch.commit();

    console.log('Workout created:', { id: workoutRef.id, name: newWorkoutName, exercises });
    res.status(201).json({ id: workoutRef.id, name: newWorkoutName, exercises });
  } catch (error) {
    console.error('Error creating workout:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Duplicate a workout with numbered suffixes if duplicates exist
router.post('/:workoutId/duplicate', async (req, res) => {
  try {
    const { workoutId } = req.params;
    const uid = req.userId;

    // Fetch the original workout
    const workoutDoc = await db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .get();

    if (!workoutDoc.exists) {
      console.error(`Workout with ID ${workoutId} not found for user ${uid}`);
      return res.status(404).json({ error: 'Workout not found' });
    }

    const originalWorkoutData = workoutDoc.data();
    console.log('Original workout data:', originalWorkoutData);

    // Generate a new workout name with a suffix
    const workoutsCollectionRef = db.collection('users').doc(uid).collection('workouts');
    const snapshot = await workoutsCollectionRef
      .where('name', '>=', originalWorkoutData.name)
      .where('name', '<=', originalWorkoutData.name + '\uf8ff')
      .get();

    let newWorkoutName;
    if (snapshot.empty) {
      newWorkoutName = originalWorkoutData.name + ' (Copy)';
    } else {
      let maxSuffix = 0;
      snapshot.docs.forEach((doc) => {
        const docName = doc.data().name;
        const regex = new RegExp(`^${originalWorkoutData.name} \\((\\d+)\\)$`);
        const match = docName.match(regex);
        if (match) {
          const suffix = parseInt(match[1], 10);
          maxSuffix = Math.max(maxSuffix, suffix);
        }
      });
      newWorkoutName = `${originalWorkoutData.name} (${maxSuffix + 1})`;
    }

    console.log('Generated new workout name:', newWorkoutName);

    // Create a new workout document
    const newWorkoutRef = workoutsCollectionRef.doc();
    const newWorkoutData = {
      ...originalWorkoutData,
      name: newWorkoutName,
      createdAt: new Date().toISOString(),
    };

    // Remove Firestore metadata fields if present
    delete newWorkoutData.id;

    console.log('New workout data to be saved:', newWorkoutData);

    await newWorkoutRef.set(newWorkoutData);

    // Duplicate the exercises subcollection
    const originalExercisesSnapshot = await workoutDoc.ref.collection('exercises').get();
    const batch = db.batch();
    const newExercises = []; // Array to store new exercises with IDs
    
    originalExercisesSnapshot.forEach((doc) => {
      const newExerciseRef = newWorkoutRef.collection('exercises').doc();
      const exerciseData = doc.data();
      batch.set(newExerciseRef, exerciseData);
      
      // Store the new exercise with its ID
      newExercises.push({
        id: newExerciseRef.id,
        ...exerciseData
      });
    });
    
    
    await batch.commit();

    // Create exercise preview just like in the GET endpoint
    const exercisePreview = newExercises.slice(0, 5).map(exercise => ({
      id: exercise.id,
      name: exercise.name,
    }));

    console.log('Workout duplicated successfully with ID:', newWorkoutRef.id);
    res.status(201).json({ 
      id: newWorkoutRef.id,
      name: newWorkoutName,
      createdAt: newWorkoutData.createdAt,
      exercises: newExercises // Include the exercises with their new IDs
    });
  } catch (error) {
    console.error('Error duplicating workout:', error.message, error.stack); // Log detailed error
    res.status(500).json({ error: 'Failed to duplicate workout' });
  }
});

// Get all workouts for a user with exercise previews
router.get('/', async (req, res) => {
  try {
    const snapshot = await db
      .collection('users')
      .doc(req.userId)
      .collection('workouts')
      .orderBy('createdAt', 'desc')
      .get();

    const workouts = await Promise.all(
      snapshot.docs.map(async (doc) => {
        const workoutData = { id: doc.id, ...doc.data() };

        // Fetch a preview of exercises (e.g., limit to 3 exercises)
        const exercisesSnapshot = await db
          .collection('users')
          .doc(req.userId)
          .collection('workouts')
          .doc(doc.id)
          .collection('exercises')
          .limit(5) // Adjust the limit as needed
          .get();

        const exercisePreview = exercisesSnapshot.docs.map((exerciseDoc) => ({
          id: exerciseDoc.id,
          name: exerciseDoc.data().name,
        }));

        // Add the exercise preview to the workout data
        return { ...workoutData, exercisePreview };
      })
    );

    res.status(200).json(workouts);
  } catch (error) {
    console.error('Error fetching workouts with exercise previews:', error);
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
    const { sets, reps, weight } = req.body;

    // added an input validation
    if (sets !== undefined && (!Number.isInteger(sets) || sets <= 0)) {
      return res.status(400).json({ error: '"sets" must be a positive integer.' });
    }
    if (reps !== undefined && (!Number.isInteger(reps) || reps <= 0)) {
      return res.status(400).json({ error: '"reps" must be a positive integer.' });
    }
    if (weight !== undefined && (typeof weight !== 'number' || weight < 0)) {
      return res.status(400).json({ error: '"weight" must be a non-negative number.' });
    }

    // Proceed with the update logic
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

// Update an entire workout (name and exercises)
router.put('/:workoutId/complete', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;
    const { name, exercises } = req.body;

    if (!name || !Array.isArray(exercises)) {
      return res.status(400).json({ error: 'Name and exercises array are required' });
    }

    // Get references
    const workoutRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId);

    // Verify workout exists
    const workoutDoc = await workoutRef.get();
    if (!workoutDoc.exists) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    console.log(`Updating workout ${workoutId} with name ${name} and ${exercises.length} exercises`);

    // 1. Update workout name
    await workoutRef.update({ name });

    // 2. Get existing exercises
    const exercisesSnapshot = await workoutRef.collection('exercises').get();
    const existingExercises = {};
    exercisesSnapshot.forEach(doc => {
      existingExercises[doc.id] = doc.ref;
    });

    // 3. Use batch write for atomic operation
    const batch = db.batch();

    // 4. Process each exercise
    const updatedExerciseIds = [];
    const newExerciseIds = [];

    for (const exercise of exercises) {
      if (exercise.id && existingExercises[exercise.id]) {
        // Update existing exercise
        batch.set(existingExercises[exercise.id], exercise, { merge: false });
        updatedExerciseIds.push(exercise.id);
        delete existingExercises[exercise.id]; // Remove from tracking object
      } else {
        // Add new exercise
        const newExerciseRef = workoutRef.collection('exercises').doc();
        batch.set(newExerciseRef, exercise);
        newExerciseIds.push(newExerciseRef.id);
      }
    }

    // 5. Delete exercises that weren't in the updated list
    Object.values(existingExercises).forEach(ref => {
      batch.delete(ref);
    });

    // 6. Commit all changes
    await batch.commit();

    // 7. Fetch updated exercise preview for response
    const updatedExercisesSnapshot = await workoutRef.collection('exercises').limit(5).get();
    const exercisePreview = updatedExercisesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name,
    }));

    res.status(200).json({ 
      message: 'Workout updated successfully',
      id: workoutId,
      name,
      exercisePreview,
      updatedExerciseIds,
      newExerciseIds,
      deletedExerciseCount: Object.keys(existingExercises).length
    });
  } catch (error) {
    console.error('Error updating complete workout:', error);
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

    // Delete all exercises in the workout
    const exercisesRef = workoutRef.collection('exercises');
    const exercisesSnapshot = await exercisesRef.get();
    const batch = db.batch();

    exercisesSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    // Delete the workout document
    await workoutRef.delete();

    res.status(200).json({ message: 'Workout and all exercises deleted successfully.' });
  } catch (error) {
    console.error('Error deleting workout:', error); // Log the error for debugging
    res.status(500).json({ error: 'Failed to delete workout. Please try again later.' });
  }
});

module.exports = router;
