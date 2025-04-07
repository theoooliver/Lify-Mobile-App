// routes/diet.js
// link to access the food dashboard (just so I dont lose it) https://spoonacular.com/food-api/console#Dashboard
const express = require('express');
const axios = require('axios');
const admin = require('../../config/firebase'); // Firebase Admin instance
const router = express.Router();
const firestore = admin.firestore(); // This initializes Firestore for use

// GET for recipes only
router.get('/recipes', async (req, res) => {
  const query = req.query.query || ''; // Get search query from URL, default to empty string
  try {
    // Make a GET request to Spoonacular's complexSearch endpoint
    const response = await axios.get('https://api.spoonacular.com/recipes/complexSearch', {
      params: {
        query,
        apiKey: "REDACTED", // Hide this later
        number: 10, // Optional: limit the number of results
      },
    });

    res.status(200).json(response.data);
  } catch (error) {
    console.error('Error fetching recipes from Spoonacular:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to fetch recipes' });
  }
});

// GET request for products:
router.get('/products', async (req, res) => {
    const query = req.query.query || '';
    try {
      const response = await axios.get('https://api.spoonacular.com/food/products/search', {
        params: {
          query,
          apiKey: process.env.SPOONACULAR_API_KEY, // Ensure your API key is stored in env variables
          number: 10  // Number of results to return
        },
      });
      res.status(200).json(response.data);
    } catch (error) {
      console.error('Error fetching products from Spoonacular:', error.response?.data || error.message);
      res.status(500).json({ error: 'Failed to fetch products' });
    }
});

// POST /api/diet/mealLog
// Log a meal for the authenticated user
router.post('/mealLog', async (req, res) => {
    try {
      const uid = req.user.uid;
      const { 
        mealType, 
        mealId, 
        servings, 
        eatenAt, 
        protein,    // New field
        carbs,      // New field
        calories,   // New field
        extraData 
      } = req.body;
      
      // Validate required fields
      if (!mealType || !mealId || !servings || !eatenAt) {
        return res.status(400).json({ error: 'mealType, mealId, servings, and eatenAt are required.' });
      }
  
      const logData = {
        mealType,            // e.g., "breakfast", "lunch", "dinner", "snack"
        mealId,              // could be a reference to a recipe or product
        servings,            // number of servings consumed
        eatenAt,             // when the meal was eaten (ISO string)
        protein: protein || null,    // New field - protein in grams
        carbs: carbs || null,        // New field - carbs in grams
        calories: calories || null,  // New field - calories in kcal
        extraData: extraData || {},  // optional additional details
        loggedAt: new Date().toISOString(), // when the log was created
      };
  
      const logRef = await firestore
        .collection('users')
        .doc(uid)
        .collection('mealLogs')
        .add(logData);
  
      res.status(201).json({ message: 'Meal log created successfully.', logId: logRef.id, data: logData });
    } catch (error) {
      console.error('Error logging meal:', error);
      res.status(500).json({ error: error.message });
    }
});
  
// GET /api/diet/mealLog
// Retrieve all meal logs for the authenticated user
router.get('/mealLog', async (req, res) => {
  try {
    const uid = req.user.uid;
    const { date } = req.query;
    let query = firestore
      .collection('users')
      .doc(uid)
      .collection('mealLogs')
      .orderBy('loggedAt', 'desc');

    if (date) {
      const startOfDay = new Date(`${date}T00:00:00.000Z`);
      const endOfDay = new Date(`${date}T23:59:59.999Z`);
      query = query
        .where('eatenAt', '>=', startOfDay.toISOString())
        .where('eatenAt', '<=', endOfDay.toISOString());
    }

    const snapshot = await query.get();
    const mealLogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.status(200).json(mealLogs);
  } catch (error) {
    console.error('Error fetching meal logs:', error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/diet/mealLog/:logId
// Delete a specific meal log for the authenticated user
router.delete('/mealLog/:logId', async (req, res) => {
  try {
    const uid = req.user.uid;
    const { logId } = req.params;

    await firestore
      .collection('users')
      .doc(uid)
      .collection('mealLogs')
      .doc(logId)
      .delete();

    res.status(200).json({ message: 'Meal log deleted successfully.' });
  } catch (error) {
    console.error('Error deleting meal log:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
