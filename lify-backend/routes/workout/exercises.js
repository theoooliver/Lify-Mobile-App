const express = require('express');
const router = express.Router();
const admin = require('../../config/firebase');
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

    // Use Firestore's collection to search in the "exercises-prepopulated" collection
    let exercisesQuery = db.collection('exercises-prepopulated');

    // If a query is provided, filter by the document ID (lowercase name)
    if (query && typeof query === 'string') {
      const lowerQuery = query.toLowerCase();
      exercisesQuery = exercisesQuery
        .where(admin.firestore.FieldPath.documentId(), '>=', lowerQuery)
        .where(admin.firestore.FieldPath.documentId(), '<=', lowerQuery + '\uf8ff');
    }

    // If muscleGroup is provided, filter by muscleGroup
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