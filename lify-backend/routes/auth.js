// routes/auth.js
const express = require('express');
const router = express.Router();
const admin = require('../config/firebase'); // Firebase Admin instance

// If you haven't already, ensure your firebase config exports an admin instance.
// You can also get a Firestore instance from admin like this:
const firestore = admin.firestore();

// POST /register - Register a new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName, dateOfBirth } = req.body;

    // Create the user using Firebase Admin's auth service
    const userRecord = await admin.auth().createUser({
      email,
      password,
      displayName,
    });

    // Save additional user info in Firestore
    await firestore.collection('users').doc(userRecord.uid).set({
      email: userRecord.email,
      displayName,
      dateOfBirth, // Should be an ISO string or null
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({ uid: userRecord.uid, email: userRecord.email });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
