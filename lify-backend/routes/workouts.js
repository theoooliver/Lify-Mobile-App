const express = require('express');
const router = express.Router();
const admin = require('../config/firebase'); // Ensure correct path

router.post('/', async (req, res) => {
  const { name, exercises } = req.body;  // exercises is an array of exercise objects
  const uid = req.user.uid; // Assumed to be set by your verifyToken middleware

  try {
    // Validate each exercise by checking if it exists in the pre-populated exercises collection.
    const exerciseChecks = exercises.map(exercise => {
      console.log(`Checking exercise with id: "${exercise.exerciseId}"`);
      return admin.firestore().collection('exercises-prepopulated').doc(exercise.exerciseId).get();
    });

    const exerciseDocs = await Promise.all(exerciseChecks);

    // Loop through the results to verify that each exercise exists
    for (let index = 0; index < exerciseDocs.length; index++) {
      if (!exerciseDocs[index].exists) {
        console.error(`Exercise with id "${exercises[index].exerciseId}" does not exist.`);
        return res.status(400).json({ 
          error: `Exercise with id "${exercises[index].exerciseId}" does not exist. Please choose a valid exercise.` 
        });
      } else {
        console.log(`Exercise "${exercises[index].exerciseId}" exists.`);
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
      const exerciseDocRef = exercisesCollectionRef.doc(); // Auto-generated ID
      batch.set(exerciseDocRef, exercise);
    });

    await batch.commit();

    res.status(201).json({ workoutId: workoutDocRef.id, createdAt: workoutData.createdAt});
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
  
// acessing each workout uniquely:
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

module.exports = router;
