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
    const { email, password, displayName, dateOfBirth, weight, height, activityLevel } = req.body;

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
      height: height || null,
      weight: weight || null,
      activityLevel: activityLevel || 1.4,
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
    const { displayName, password, weight, height, activityLevel } = req.body;

    // Check if any update fields are provided
    if (!displayName && !password && !weight && !height && activityLevel === undefined) {
      return res.status(400).json({ 
        error: 'No update fields provided. Please include at least one field to update.' 
      });
    }

    // Build the update object for Firebase Auth
    const authUpdateData = {};
    if (displayName) {
      authUpdateData.displayName = displayName;
    }
    if (password) {
      authUpdateData.password = password;
    }

    // Update Firebase Auth if needed
    if (Object.keys(authUpdateData).length > 0) {
      await admin.auth().updateUser(uid, authUpdateData);
    }

    // Build Firestore update data
    const firestoreUpdateData = {};
    if (displayName) firestoreUpdateData.displayName = displayName;
    if (weight !== undefined) firestoreUpdateData.weight = parseFloat(weight);
    if (height !== undefined) firestoreUpdateData.height = parseFloat(height);
    
    // Validate activity level
    if (activityLevel !== undefined) {
      const level = parseFloat(activityLevel);
      // Fix the validation to allow 1.4 and 1.8 as valid values
      if (isNaN(level) || level < 1.4 || level > 1.8) {
        return res.status(400).json({ error: 'Activity level must be between 1.4 and 1.8 inclusive' });
      }
      firestoreUpdateData.activityLevel = level;
    }

    // Update Firestore profile data
    if (Object.keys(firestoreUpdateData).length > 0) {
      await firestore.collection('users').doc(uid).set(firestoreUpdateData, { merge: true });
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
