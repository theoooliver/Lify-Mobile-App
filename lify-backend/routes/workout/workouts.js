const express = require('express');
const router = express.Router();
const { getFirestore, doc, setDoc, collection, deleteDoc, writeBatch } = require('firebase-admin/firestore');
const admin = require('firebase-admin');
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

    // Get the highest position (lowest numerical value is at the top)
    const highestPositionDoc = await workoutsCollectionRef
      .orderBy('position', 'asc')
      .limit(1)
      .get();
      
    // Set position to be first (lowest value)
    let position = 10;
    if (!highestPositionDoc.empty) {
      position = highestPositionDoc.docs[0].data().position - 10;
    }
    
    // Create workout with position
    const workoutRef = workoutsCollectionRef.doc(); // Auto-generate a new workout ID
    const workoutData = {
      name: newWorkoutName,
      createdAt: new Date().toISOString(),
      position: position,
    };

    await workoutRef.set(workoutData);

    // Save exercises as a subcollection with position values
    const exercisesCollectionRef = workoutRef.collection('exercises');
    const batch = db.batch();

    // Add position field to each exercise (10, 20, 30, etc.)
    exercises.forEach((exercise, index) => {
      const exerciseRef = exercisesCollectionRef.doc();
      const position = (index + 1) * 10;
      
      const exerciseWithDefaults = {
        ...exercise,
        sets: exercise.sets ?? 0,
        reps: exercise.reps ?? 0,
        weight: exercise.weight ?? 0,
        position,
        restTimer: exercise.restTimer ?? 60, // Default rest time 60 seconds
        timerEnabled: exercise.timerEnabled ?? true, // Whether timer is enabled
        createdAt: new Date().toISOString()
      };
      
      batch.set(exerciseRef, exerciseWithDefaults);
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
    const originalExercisesSnapshot = await workoutDoc.ref
      .collection('exercises')
      .orderBy('position', 'asc') // Get exercises in correct order to start with
      .get();
      
    const batch = db.batch();
    const newExercises = []; // Array to store new exercises with IDs
    
    originalExercisesSnapshot.forEach((doc) => {
      const newExerciseRef = newWorkoutRef.collection('exercises').doc();
      const exerciseData = doc.data();
      
      // Make sure to keep the position value when duplicating
      const exerciseWithPosition = {
        ...exerciseData,
        sets: exerciseData.sets ?? 0,    // Default to 0
        reps: exerciseData.reps ?? 0,    // Default to 0
        weight: exerciseData.weight ?? 0, // Default to 0
        position: exerciseData.position || (newExercises.length * 10 + 10),
        createdAt: new Date().toISOString()
      };
      
      batch.set(newExerciseRef, exerciseWithPosition);
      
      // Store the new exercise with its ID
      newExercises.push({
        id: newExerciseRef.id,
        ...exerciseWithPosition
      });
    });
    
    
    await batch.commit();

    // Sort the exercises by position before creating the preview
    const sortedExercises = [...newExercises].sort((a, b) => a.position - b.position);
    
    // Create exercise preview from sorted exercises
    const exercisePreview = sortedExercises.slice(0, 5).map(exercise => ({
      id: exercise.id,
      name: exercise.name,
    }));

    console.log('Workout duplicated successfully with ID:', newWorkoutRef.id);
    res.status(201).json({ 
      id: newWorkoutRef.id,
      name: newWorkoutName,
      createdAt: newWorkoutData.createdAt,
      exercises: sortedExercises, // Return sorted exercises
      exercisePreview // From sorted exercises
    });
  } catch (error) {
    console.error('Error duplicating workout:', error.message, error.stack); // Log detailed error
    res.status(500).json({ error: 'Failed to duplicate workout' });
  }
});

// Get all workouts for a user with exercise previews
router.get('/', async (req, res) => {
  try {
    console.log('Fetching workouts with ordering...');
    const workoutsRef = db.collection('users').doc(req.userId).collection('workouts');
    
    // Improved approach: first get all workouts
    const allWorkoutsSnapshot = await workoutsRef.get();
    let workouts = [];
    
    // Check if any workout has an order field that is numeric
    let hasOrderField = false;
    allWorkoutsSnapshot.forEach(doc => {
      const data = doc.data();
      workouts.push({ id: doc.id, ...data });
      
      if (data.order !== undefined && data.order !== null && typeof data.order === 'number') {
        hasOrderField = true;
      }
    });
    
    console.log(`Found ${workouts.length} workouts, hasOrderField: ${hasOrderField}`);
    
    // Sort workouts by order if available, otherwise by creation date
    if (hasOrderField) {
      console.log('Sorting workouts by order field');
      workouts.sort((a, b) => {
        // If both have order fields, sort by order
        if (a.order !== undefined && b.order !== undefined) {
          return a.order - b.order;
        }
        // If only one has order, prioritize the one with order
        else if (a.order !== undefined) {
          return -1;
        }
        else if (b.order !== undefined) {
          return 1;
        }
        // Otherwise sort by creation date (newest first)
        else {
          return new Date(b.createdAt) - new Date(a.createdAt);
        }
      });
    } else {
      console.log('Sorting workouts by creation date');
      workouts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    
    // Now proceed with fetching exercise previews
    const workoutsWithPreviews = await Promise.all(
      workouts.map(async (workout) => {
        try {
          // Try with position ordering first
          const exercisesSnapshot = await db
            .collection('users')
            .doc(req.userId)
            .collection('workouts')
            .doc(workout.id)
            .collection('exercises')
            .orderBy('position', 'asc')
            .limit(5)
            .get();
          
          if (exercisesSnapshot.empty) {
            const fallbackSnapshot = await db
              .collection('users')
              .doc(req.userId)
              .collection('workouts')
              .doc(workout.id)
              .collection('exercises')
              .limit(5)
              .get();
              
            const exercisePreview = fallbackSnapshot.docs.map(doc => ({
              id: doc.id,
              name: doc.data().name || 'Unnamed Exercise'
            }));
            
            return { ...workout, exercisePreview };
          }
          
          const exercisePreview = exercisesSnapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name || 'Unnamed Exercise'
          }));
          
          return { ...workout, exercisePreview };
        } catch (err) {
          console.error(`Error fetching exercises for workout ${workout.id}:`, err);
          return { ...workout, exercisePreview: [] };
        }
      })
    );

    console.log(`Returning ${workoutsWithPreviews.length} workouts with exercise previews`);
    res.status(200).json(workoutsWithPreviews);
  } catch (error) {
    console.error('Error fetching workouts with exercise previews:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get a specific workout by ID with ordered exercises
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

    // Order exercises by position
    const exercisesSnapshot = await db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .orderBy('position', 'asc') // Order by position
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

// Add an exercise to a workout - with position field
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

    // Find the highest current position value
    const highestPositionDoc = await workoutRef.collection('exercises')
      .orderBy('position', 'desc')
      .limit(1)
      .get();
      
    // Set position to be after the last exercise (or 1 if it's the first exercise)
    let nextPosition = 1;
    if (!highestPositionDoc.empty) {
      const highestPosition = highestPositionDoc.docs[0].data().position || 0;
      nextPosition = highestPosition + 10; // Use gap of 10 for easier reordering later
    }

    // Add position to the exercise data with defaults for sets, reps, and weight
    const exerciseWithPosition = {
      ...exercise,
      sets: exercise.sets ?? 0,     // Default to 0 if not provided
      reps: exercise.reps ?? 0,     // Default to 0 if not provided
      weight: exercise.weight ?? 0, // Also default weight to 0
      position: nextPosition,
      restTimer: exercise.restTimer ?? 60, // Default rest time 60 seconds
      timerEnabled: exercise.timerEnabled ?? true, // Whether timer is enabled
      createdAt: new Date().toISOString() // Keep timestamp for reference
    };

    const exercisesCollectionRef = workoutRef.collection('exercises');
    const newExerciseRef = await exercisesCollectionRef.add(exerciseWithPosition);

    res.status(201).json({ 
      message: 'Exercise added successfully.',
      exerciseId: newExerciseRef.id,
      position: nextPosition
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

// Reorder an exercise within a workout
router.put('/:workoutId/exercises/:exerciseId/reorder', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId, exerciseId } = req.params;
    const { newPosition } = req.body;
    
    if (newPosition === undefined || typeof newPosition !== 'number') {
      return res.status(400).json({ error: 'newPosition is required and must be a number' });
    }

    const workoutRef = db.collection('users').doc(uid).collection('workouts').doc(workoutId);
    const exerciseRef = workoutRef.collection('exercises').doc(exerciseId);
    
    // Check if exercise exists
    const exerciseDoc = await exerciseRef.get();
    if (!exerciseDoc.exists) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    // Update the position
    await exerciseRef.update({ position: newPosition });
    
    res.status(200).json({ 
      message: 'Exercise position updated successfully',
      exerciseId,
      position: newPosition
    });
  } catch (error) {
    console.error('Error reordering exercise:', error);
    res.status(500).json({ error: error.message });
  }
});

// Reorder a workout in the list
router.put('/:workoutId/reorder', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;
    const { newPosition } = req.body;
    
    if (newPosition === undefined || typeof newPosition !== 'number') {
      return res.status(400).json({ error: 'newPosition is required and must be a number' });
    }

    const db = getFirestore();
    const workoutRef = db.collection('users').doc(uid).collection('workouts').doc(workoutId);
    
    // Check if workout exists
    const workoutDoc = await workoutRef.get();
    if (!workoutDoc.exists) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    // Get current position
    const currentPosition = workoutDoc.data().position;

    // Update the position
    await workoutRef.update({ position: newPosition });
    
    // The crucial part - shift other workouts with the same position
    if (currentPosition !== newPosition) {
      // Find any workouts with the exact same position
      const duplicatePositionsSnapshot = await db
        .collection('users')
        .doc(uid)
        .collection('workouts')
        .where('position', '==', newPosition)
        .where('__name__', '!=', workoutId) // Exclude the one we just updated
        .get();
      
      if (!duplicatePositionsSnapshot.empty) {
        // We have duplicates! Shift them slightly to maintain uniqueness
        const batch = db.batch();
        duplicatePositionsSnapshot.docs.forEach((doc, index) => {
          // Add a small increment to create uniqueness
          batch.update(doc.ref, { position: newPosition + 0.1 + (index * 0.1) });
        });
        await batch.commit();
      }
    }
    
    res.status(200).json({ 
      message: 'Workout position updated successfully',
      workoutId,
      position: newPosition
    });
  } catch (error) {
    console.error('Error reordering workout:', error);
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
    const { name, exercises, position } = req.body;

    console.log(`Updating workout ${workoutId} with data:`, JSON.stringify(req.body, null, 2));

    if (!name || !Array.isArray(exercises)) {
      console.error('Invalid input data:', { name, exercises });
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

    // Update data object - include order field if position is provided
    const updateData = { name };
    
    // If a position/order was provided, store it
    if (position !== undefined) {
      console.log(`Setting workout order to ${position}`);
      updateData.order = Number(position); // Ensure it's stored as a number
    }

    // 1. Update workout name and order if provided
    await workoutRef.update(updateData);

    // 2. Get existing exercises
    const exercisesSnapshot = await workoutRef.collection('exercises').get();
    const existingExercises = {};
    exercisesSnapshot.forEach(doc => {
      existingExercises[doc.id] = {
        ref: doc.ref,
        data: doc.data()
      };
    });

    // 3. Use batch write for atomic operation
    const batch = db.batch();

    // 4. Process each exercise
    const updatedExerciseIds = [];
    const newExerciseIds = [];

    for (const exercise of exercises) {
      if (!exercise.name) {
        console.error('Exercise missing name:', exercise);
        continue; // Skip invalid exercises
      }
      
      // Ensure exercise has position
      if (!exercise.position) {
        const positions = Object.values(existingExercises)
          .map(ex => ex.data.position || 0);
        const maxPosition = positions.length ? Math.max(...positions) : 0;
        exercise.position = maxPosition + 10;
      }

      if (exercise.id && existingExercises[exercise.id]) {
        // Update existing exercise but preserve position
        const existingData = existingExercises[exercise.id].data;
        const updatedExercise = {
          ...exercise,
          position: existingData.position || exercise.position,
          updatedAt: new Date().toISOString()
        };
        
        batch.set(existingExercises[exercise.id].ref, updatedExercise, { merge: true });
        updatedExerciseIds.push(exercise.id);
        delete existingExercises[exercise.id]; // Remove from tracking object
      } else {
        // Add new exercise with position
        const newExerciseRef = workoutRef.collection('exercises').doc();
        const newExercise = {
          ...exercise,
          position: exercise.position || ((newExerciseIds.length + 1) * 10),
          createdAt: new Date().toISOString()
        };
        
        batch.set(newExerciseRef, newExercise);
        newExerciseIds.push(newExerciseRef.id);
      }
    }

    // 5. Delete exercises that weren't in the updated list
    Object.values(existingExercises).forEach(ex => {
      batch.delete(ex.ref);
    });

    // 6. Commit all changes
    await batch.commit();

    // 7. Fetch updated exercise list in correct order
    const updatedExercisesSnapshot = await workoutRef
      .collection('exercises')
      .orderBy('position', 'asc')
      .get();
      
    const updatedExercises = updatedExercisesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // 8. Create exercise preview from first 5 exercises
    const exercisePreview = updatedExercises.slice(0, 5).map(exercise => ({
      id: exercise.id,
      name: exercise.name,
    }));

    const response = { 
      message: 'Workout updated successfully',
      id: workoutId,
      name,
      exercises: updatedExercises,
      exercisePreview,
      updatedExerciseIds,
      newExerciseIds,
      deletedExerciseCount: Object.keys(existingExercises).length
    };
    
    console.log(`Workout ${workoutId} updated successfully with ${updatedExercises.length} exercises`);
    
    res.status(200).json(response);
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

// Migration utility function - Run this once to add position to existing exercises
router.post('/migrate/add-positions', async (req, res) => {
  try {
    const uid = req.userId;
    
    // Get all user's workouts
    const workoutsSnapshot = await db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .get();
    
    let totalUpdated = 0;
    
    // For each workout, update its exercises
    for (const workoutDoc of workoutsSnapshot.docs) {
      const workoutId = workoutDoc.id;
      const exercisesRef = db
        .collection('users')
        .doc(uid)
        .collection('workouts')
        .doc(workoutId)
        .collection('exercises');
        
      // Get all exercises in this workout
      const exercisesSnapshot = await exercisesRef.get();
      
      if (!exercisesSnapshot.empty) {
        const batch = db.batch();
        let position = 10;
        
        // Assign positions with increments of 10
        exercisesSnapshot.docs.forEach(doc => {
          // Only update if no position exists
          if (doc.data().position === undefined) {
            batch.update(doc.ref, { position });
            position += 10;
            totalUpdated++;
          }
        });
        
        if (totalUpdated > 0) {
          await batch.commit();
        }
      }
    }
    
    res.status(200).json({ 
      message: `Migration complete. Updated positions for ${totalUpdated} exercises.`
    });
  } catch (error) {
    console.error('Error during migration:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add a new migration function to ensure all workouts have order fields
router.post('/migrate/add-order-fields', async (req, res) => {
  try {
    const uid = req.userId;
    
    console.log(`Running order migration for user ${uid}`);
    
    // Get all user's workouts
    const workoutsSnapshot = await db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .get();
    
    let totalUpdated = 0;
    
    // Process in batches for better performance
    const batch = db.batch();
    
    // For each workout, update order field if missing
    workoutsSnapshot.docs.forEach((doc, index) => {
      const data = doc.data();
      
      if (data.order === undefined) {
        // Set order based on creation date (newer workouts first)
        // We invert the index so newer workouts come first in the default sort
        const order = workoutsSnapshot.docs.length - index - 1;
        
        console.log(`Setting order ${order} for workout ${doc.id} - ${data.name}`);
        batch.update(doc.ref, { order });
        totalUpdated++;
      }
    });
    
    if (totalUpdated > 0) {
      await batch.commit();
    }
    
    res.status(200).json({ 
      message: `Migration complete. Added order fields to ${totalUpdated} workouts.`
    });
  } catch (error) {
    console.error('Error during order field migration:', error);
    res.status(500).json({ error: error.message });
  }
});

// Log timer information for an exercise
router.post('/:workoutId/exercises/:exerciseId/timer', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId, exerciseId } = req.params;
    const { duration, setNumber } = req.body;
    
    if (duration === undefined || typeof duration !== 'number') {
      return res.status(400).json({ error: 'duration is required and must be a number' });
    }
    
    const exerciseRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .doc(exerciseId);
      
    const exerciseDoc = await exerciseRef.get();
    if (!exerciseDoc.exists) {
      return res.status(404).json({ error: 'Exercise not found' });
    }
    
    // Create a new timer log entry
    const timerLog = {
      duration,
      setNumber: setNumber || 0,
      timestamp: new Date().toISOString()
    };
    
    // Update the exercise with the new timer log - fix the admin.firestore reference
    // First get any existing timer logs
    const currentData = exerciseDoc.data();
    const timerLogs = currentData.timerLogs || [];
    timerLogs.push(timerLog);
    
    await exerciseRef.update({
      restTimer: duration, // Update default rest timer for future sets
      timerLogs: timerLogs // Use regular array instead of FieldValue.arrayUnion
    });
    
    res.status(200).json({ 
      message: 'Timer information saved successfully',
      timerLog
    });
  } catch (error) {
    console.error('Error saving timer information:', error);
    res.status(500).json({ error: error.message });
  }
});

// Manage timer settings for an exercise
router.put('/:workoutId/exercises/:exerciseId/timer', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId, exerciseId } = req.params;
    const { restTimer, timerEnabled } = req.body;
    
    if (restTimer === undefined && timerEnabled === undefined) {
      return res.status(400).json({ error: 'No timer settings provided to update' });
    }
    
    // Validate inputs
    if (restTimer !== undefined && (typeof restTimer !== 'number' || restTimer < 0)) {
      return res.status(400).json({ error: 'restTimer must be a non-negative number' });
    }
    
    if (timerEnabled !== undefined && typeof timerEnabled !== 'boolean') {
      return res.status(400).json({ error: 'timerEnabled must be a boolean' });
    }
    
    const exerciseRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .doc(exerciseId);
      
    const exerciseDoc = await exerciseRef.get();
    if (!exerciseDoc.exists) {
      return res.status(404).json({ error: 'Exercise not found' });
    }
    
    // Build update object
    const updateData = {};
    if (restTimer !== undefined) updateData.restTimer = restTimer;
    if (timerEnabled !== undefined) updateData.timerEnabled = timerEnabled;
    
    // Update the exercise
    await exerciseRef.update(updateData);
    
    res.status(200).json({ 
      message: 'Timer settings updated successfully',
      exerciseId,
      ...updateData
    });
  } catch (error) {
    console.error('Error updating timer settings:', error);
    res.status(500).json({ error: error.message });
  }
});

// Log completed sets with timing data
router.post('/:workoutId/exercises/:exerciseId/completedSet', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId, exerciseId } = req.params;
    const { setNumber, weight, reps, duration } = req.body;
    
    if (setNumber === undefined || typeof setNumber !== 'number') {
      return res.status(400).json({ error: 'setNumber is required and must be a number' });
    }
    
    const exerciseRef = db
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .doc(exerciseId);
      
    const exerciseDoc = await exerciseRef.get();
    if (!exerciseDoc.exists) {
      return res.status(404).json({ error: 'Exercise not found' });
    }
    
    // Create a completed set record
    const completedSet = {
      setNumber,
      weight: weight ?? 0,
      reps: reps ?? 0,
      duration: duration ?? 0,  // How long the rest was
      timestamp: new Date().toISOString()
    };
    
    // Get existing completed sets or initialize empty array
    const exerciseData = exerciseDoc.data();
    const completedSets = exerciseData.completedSets || [];
    
    // Add or update the set
    const existingIndex = completedSets.findIndex(set => set.setNumber === setNumber);
    if (existingIndex >= 0) {
      completedSets[existingIndex] = completedSet;
    } else {
      completedSets.push(completedSet);
    }
    
    // Sort by set number
    completedSets.sort((a, b) => a.setNumber - b.setNumber);
    
    // Update the exercise
    await exerciseRef.update({ completedSets });
    
    res.status(200).json({ 
      message: 'Completed set recorded successfully',
      exerciseId,
      completedSet
    });
  } catch (error) {
    console.error('Error recording completed set:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add a dedicated endpoint for updating workout order only
router.put('/:workoutId/order', async (req, res) => {
  try {
    const uid = req.userId;
    const { workoutId } = req.params;
    const { order } = req.body;
    
    if (order === undefined || typeof order !== 'number') {
      return res.status(400).json({ error: 'order must be a number' });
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
    
    console.log(`Setting order ${order} for workout ${workoutId}`);
    await workoutRef.update({ order });
    
    res.status(200).json({ 
      message: 'Workout order updated successfully',
      id: workoutId,
      order
    });
  } catch (error) {
    console.error('Error updating workout order:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
