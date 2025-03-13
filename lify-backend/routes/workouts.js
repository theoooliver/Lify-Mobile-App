const express = require('express');
const router = express.Router();
const admin = require('../config/firebase'); // Ensure correct path

// PUT /api/workouts/:workoutId - Update workout header and/or exercises
router.put('/:workoutId', async (req, res) => {
  try {
    const uid = req.user.uid;
    const { workoutId } = req.params;
    const { name, exercises } = req.body; // 'exercises' can be an array of exercise objects with an 'id' property

    // Get reference to the workout document
    const workoutRef = admin.firestore()
      .collection('users')
      .doc(uid)
      .collection('workouts')
      .doc(workoutId);

    // Update the workout header if a new name is provided
    if (name) {
      await workoutRef.set({ name }, { merge: true });
    }

    // Update exercises if provided
    if (exercises && Array.isArray(exercises)) {
      const batch = admin.firestore().batch();
      exercises.forEach(exercise => {
        // Make sure each exercise has an 'id' corresponding to its document in the subcollection.
        if (!exercise.id) return; // Skip items without an id

        const exerciseDocRef = workoutRef
          .collection('exercises')
          .doc(exercise.id);

        // Remove the 'id' property before merging (if necessary)
        const { id, ...updateData } = exercise;
        batch.set(exerciseDocRef, updateData, { merge: true });
      });
      await batch.commit();
    }

    res.status(200).json({ message: 'Workout updated successfully.' });
  } catch (error) {
    console.error("Error updating workout:", error);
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
