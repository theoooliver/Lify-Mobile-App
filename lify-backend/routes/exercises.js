const express = require('express');
const router = express.Router();
const admin = require('../config/firebase');
const { getFirestore, doc, setDoc, collection, deleteDoc, writeBatch } = require('firebase-admin/firestore');
const db = getFirestore();

router.get('/', async (req, res) => {
    try {
        const exercisesSnapshot = await admin.firestore().collection('exercises-prepopulated').get();
        const exercises = exercisesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(exercises);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching exercises' });
    }
});

router.get('/exercises/search', async (req, res) => {
  try {
    const { query, muscleGroup } = req.query; // Get search query and optional muscleGroup
    const uid = req.userId; // Ensure your middleware sets this

    // Validate the query parameter
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Invalid or missing "query" parameter' });
    }

    // Convert the query to lowercase for case-insensitive search
    const lowerQuery = query.toLowerCase();

    // Use Firestore's collectionGroup to search across all "exercises" subcollections
    let exercisesQuery = db.collectionGroup('exercises')
      .where('name_lowercase', '>=', lowerQuery)
      .where('name_lowercase', '<=', lowerQuery + '\uf8ff')
      .orderBy('name_lowercase');

    // If muscleGroup filter is provided, add it to the query
    if (muscleGroup && typeof muscleGroup === 'string') {
      exercisesQuery = exercisesQuery.where('muscleGroup', '==', muscleGroup);
    }

    // Execute the query
    const snapshot = await exercisesQuery.get();

    // Map the results to an array of exercises
    const exercises = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    res.status(200).json(exercises);
  } catch (error) {
    console.error('Error searching exercises:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;