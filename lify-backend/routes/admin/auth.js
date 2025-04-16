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
    const { email, password, displayName, username, dateOfBirth, weight, height, activityLevel, gender } = req.body;

    // Username validation
    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }
    
    // Check if username already exists (must be unique)
    const usernameQuery = await firestore.collection('users')
      .where('username', '==', username.toLowerCase())
      .get();
    
    if (!usernameQuery.empty) {
      return res.status(400).json({ error: 'Username already taken' });
    }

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
      username: username.toLowerCase(), // Store lowercase for case-insensitive uniqueness
      usernameDisplay: username, // Store original case for display
      dateOfBirth,
      height: height || null,
      weight: weight || null,
      gender: gender || null, 
      activityLevel: activityLevel || 1.4,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({ 
      uid: userRecord.uid, 
      email: userRecord.email,
      username: username
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(400).json({ error: error.message });
  }
});

// PUT /profile - Update user's profile (requires token verification)
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { displayName, username, password, weight, height, activityLevel, gender } = req.body;

    // Check if any update fields are provided
    if (!displayName && !username && !password && !weight && !height && activityLevel === undefined && gender === undefined) {
      return res.status(400).json({ 
        error: 'No update fields provided. Please include at least one field to update.' 
      });
    }

    // If username is being updated, check if it's available
    if (username) {
      const usernameQuery = await firestore.collection('users')
        .where('username', '==', username.toLowerCase())
        .get();
      
      // Make sure no other user has this username
      if (!usernameQuery.empty) {
        // Check if the found username belongs to this user or someone else
        const conflictDoc = usernameQuery.docs[0];
        if (conflictDoc.id !== uid) {
          return res.status(400).json({ error: 'Username already taken' });
        }
      }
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
    if (username) {
      firestoreUpdateData.username = username.toLowerCase();
      firestoreUpdateData.usernameDisplay = username;
    }
    if (weight !== undefined) firestoreUpdateData.weight = parseFloat(weight);
    if (height !== undefined) firestoreUpdateData.height = parseFloat(height);
    if (gender !== undefined) firestoreUpdateData.gender = gender;
    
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

    res.status(200).json({ 
      message: 'Profile updated successfully.',
      updatedFields: Object.keys({...authUpdateData, ...firestoreUpdateData})
    });
  } catch (error) {
    console.error('Profile update error:', error);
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

// GET /users/by-username/:username - Get public profile by username
router.get('/users/by-username/:username', async (req, res) => {
  try {
    const { username } = req.params;
    
    const usersSnapshot = await firestore.collection('users')
      .where('username', '==', username.toLowerCase())
      .limit(1)
      .get();
      
    if (usersSnapshot.empty) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const userDoc = usersSnapshot.docs[0];
    const userData = userDoc.data();
    
    // Return only public information
    res.status(200).json({
      uid: userDoc.id,
      username: userData.usernameDisplay || userData.username,
      displayName: userData.displayName,
      // Add any other public fields you want to expose
    });
  } catch (error) {
    console.error('Error fetching user by username:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
