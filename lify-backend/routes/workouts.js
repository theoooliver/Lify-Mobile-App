const express = require('express');
const router = express.Router();
const admin = require('../config/firebase'); // Ensure correct path

// POST /api/workouts - Create a new workout
router.post('/', async (req, res) => {
  const { name, exercises } = req.body;  // exercises can be an array of strings or objects
  const uid = req.user.uid; // Assumed to be set by your verifyToken middleware

  try {
    // Validate each exercise by checking if it exists in the pre-populated exercises collection.
    const exerciseChecks = exercises.map(exercise => {
      // Determine the exerciseId: if exercise is a string, use it directly; if object, use exercise.exerciseId.
      const exerciseId = typeof exercise === 'string' ? exercise : exercise.exerciseId;
      console.log(`Checking exercise with id: "${exerciseId}"`);
      return admin.firestore().collection('exercises-prepopulated').doc(exerciseId).get();
    });

    const exerciseDocs = await Promise.all(exerciseChecks);

    // Loop through the results to verify that each exercise exists
    for (let index = 0; index < exerciseDocs.length; index++) {
      const exerciseId = typeof exercises[index] === 'string' ? exercises[index] : exercises[index].exerciseId;
      if (!exerciseDocs[index].exists) {
        console.error(`Exercise with id "${exerciseId}" does not exist.`);
        return res.status(400).json({ 
          error: `Exercise with id "${exerciseId}" does not exist. Please choose a valid exercise.` 
        });
      } else {
        console.log(`Exercise "${exerciseId}" exists.`);
      }
    }

    // All exercises are valid; now create the workout document.
    const workoutData = {
      name,
      createdAt: new Date().toISOString()
    };

    const workoutDocRef = await admin
      .firestore()
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .add(workoutData);

    // Create a subcollection for exercises within the workout document.
    const exercisesCollectionRef = workoutDocRef.collection('exercises');
    const batch = admin.firestore().batch();

    exercises.forEach(exercise => {
      // Determine exerciseId and form exercise data accordingly.
      const exerciseId = typeof exercise === 'string' ? exercise : exercise.exerciseId;
      const exerciseData = typeof exercise === 'string' ? { exerciseId } : exercise;
      const exerciseDocRef = exercisesCollectionRef.doc(); // Auto-generated ID
      batch.set(exerciseDocRef, exerciseData);
    });

    await batch.commit();

    res.status(201).json({ workoutId: workoutDocRef.id, createdAt: workoutData.createdAt });
  } catch (error) {
    console.error("Error creating workout:", error);
    res.status(500).json({ error: error.message });
  }
});


// routes/workouts.js
router.get('/', async (req, res) => {
    try {
      const snapshot = await admin
        .firestore()
        .collection('users')
        .doc(req.user.uid)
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
  
// acessing each workout uniquely: a
router.get('/:workoutId', async (req, res) => {
  try {
    const { workoutId } = req.params;
    const uid = req.user.uid; // Provided by your verifyToken middleware

    // Get the workout header
    const workoutDoc = await admin
      .firestore()
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .get();

    if (!workoutDoc.exists) {
      return res.status(404).json({ error: 'Workout not found' });
    }
    const workoutData = workoutDoc.data();

    // Get the exercises from the subcollection
    const exercisesSnapshot = await admin
      .firestore()
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .get();

    const exercises = exercisesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Return combined workout details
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

// UPDATE SECTION
router.post('/:workoutId/exercises', async (req, res) => {
  try {
    const uid = req.user.uid;
    const { workoutId } = req.params;
    const exercise = req.body;
    const workoutRef = admin.firestore().collection('users').doc(uid).collection('workouts').doc(workoutId);

    const workoutDoc = await workoutRef.get();
    if (!workoutDoc.exists) { 
      return res.status(404).json({ error: 'workout not found'});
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

// partial updates - changing sets or reps:
router.put('/:workoutId/exercises/:exerciseId', async (req, res) => {
  try {
    const uid = req.user.uid;
    const { workoutId, exerciseId } = req.params;
    const updateData = req.body; // e.g. { sets: 4, reps: 10 }

    const exerciseDocRef = admin
      .firestore()
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .doc(exerciseId);

    // Check if the exercise doc exists
    const docSnapshot = await exerciseDocRef.get();
    if (!docSnapshot.exists) {
      return res.status(404).json({ error: 'Exercise not found in this workout.' });
    }

    // Merge the new fields
    await exerciseDocRef.set(updateData, { merge: true });

    res.status(200).json({ message: 'Exercise updated successfully.' });
  } catch (error) {
    console.error('Error updating exercise:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete an Exercise from the list:
// DELETE /api/workouts/:workoutId/exercises/:exerciseId
router.delete('/:workoutId/exercises/:exerciseId', async (req, res) => {
  try {
    const uid = req.user.uid;
    const { workoutId, exerciseId } = req.params;

    const exerciseDocRef = admin
      .firestore()
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId)
      .collection('exercises')
      .doc(exerciseId);

    // Check if the exercise doc exists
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

// REMOVING AN ENTIRE WORKOUT:
// DELETE /api/workouts/:workoutId
router.delete('/:workoutId', async (req, res) => {
  try {
    const uid = req.user.uid;
    const { workoutId } = req.params;

    const workoutRef = admin
      .firestore()
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId);

    const workoutDoc = await workoutRef.get();
    if (!workoutDoc.exists) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    // First, delete all exercises in the subcollection
    const exercisesRef = workoutRef.collection('exercises');
    const exercisesSnapshot = await exercisesRef.get();
    const batch = admin.firestore().batch();

    exercisesSnapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    // Now delete the workout doc
    await workoutRef.delete();

    res.status(200).json({ message: 'Workout and all exercises deleted successfully.' });
  } catch (error) {
    console.error('Error deleting workout:', error);
    res.status(500).json({ error: error.message });
  }
});



module.exports = router;
