const express = require('express');
const router = express.Router();
const admin = require('../config/firebase');

router.get('/', async (req, res) => {
    try {
        const exercisesSnapshot = await admin.firestore().collection('exercises-prepopulated').get();
        const exercises = exercisesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.status(200).json(exercises);
    } catch (error) {
        res.status(500).json({ error: 'Error fetching exercises' });
    }
});

module.exports = router;