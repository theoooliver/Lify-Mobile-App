// routes/auth.js
const express = require('express');
const router = express.Router();
const admin = require('../../config/firebase');
const firestore = admin.firestore();


// Import verifyToken if you need to protect any auth routes, e.g., update profile
const verifyToken = require('../../middleware/verifyToken');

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
      dateOfBirth,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({ uid: userRecord.uid, email: userRecord.email });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(400).json({ error: error.message });
  }
});

// PUT /profile - Update user's profile (requires token verification)
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { displayName, password } = req.body;

    // If neither field is provided, return an error
    if (!displayName && !password) {
      return res.status(400).json({ error: 'No update fields provided. Please include displayName and/or password.' });
    }

    // Build the update object for Firebase Auth
    const updateData = {};
    if (displayName) {
      updateData.displayName = displayName;
    }
    if (password) {
      updateData.password = password;
    }

    // Update the Firebase Auth user record
    await admin.auth().updateUser(uid, updateData);

    // Optionally update Firestore if you're storing user profile info there (we update only the displayName)
    if (displayName) {
      await firestore.collection('users').doc(uid).set({ displayName }, { merge: true });
    }

    res.status(200).json({ message: 'Profile updated successfully.' });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: error.message });
  }
});


// GET /profile - Retrieves the user's profile data from Firestore
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;
    const userDoc = await firestore.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.status(200).json(userDoc.data());
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
