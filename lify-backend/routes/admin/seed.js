// The seed works to add exercises to the database automatically.
// I can add it myself, but if I need to add a lot at once, this is useful.


const express = require('express');
const router = express.Router();
const admin = require('../../config/firebase');
const firestore = admin.firestore();

// Protecting the endpoint - might be useful later
router.use((req, res, next) => {
    const adminSecret = req.headers['x-admin-secret'];
    if (adminSecret !==  process.env.ADMIN_SECRET) {
        return res.status(403).json({error: 'Forbidden'});
    }
    next();
});

router.post('/seed-exercises', async (req, res) => {
    try {
      const { exercises } = req.body;
      if (!exercises || !Array.isArray(exercises)) {
        return res.status(400).json({ error: 'Invalid payload. Expected an array of exercises.' });
      }
  
      const batch = firestore.batch();
  
      exercises.forEach((exercise) => {
        // If an 'id' is provided, use it as the document ID; otherwise, let Firestore generate one.
        const docRef = exercise.id 
          ? firestore.collection('exercises-prepopulated').doc(exercise.id)
          : firestore.collection('exercises-prepopulated').doc();
        batch.set(docRef, exercise);
      });
  
      await batch.commit();
      res.status(201).json({ message: 'Exercises seeded successfully.' });
    } catch (error) {
      console.error('Error seeding exercises:', error);
      res.status(500).json({ error: error.message });
    }
  });
  
  module.exports = router;
