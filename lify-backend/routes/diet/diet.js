// routes/diet.js
// link to access the food dashboard (just so I dont lose it) https://spoonacular.com/food-api/console#Dashboard
const express = require('express');
const axios = require('axios');
const admin = require('../../config/firebase'); // Firebase Admin instance
const router = express.Router();
const firestore = admin.firestore(); // This initializes Firestore for use

const DIET_API_KEY = process.env.DIET_API_KEY; // Use environment variable for API key

// GET for recipes only
router.get('/recipes', async (req, res) => {
  const query = req.query.query || ''; // Get search query from URL, default to empty string
  try {
    // Make a GET request to Spoonacular's complexSearch endpoint
    const response = await axios.get('https://api.spoonacular.com/recipes/complexSearch', {
      params: {
        query,
        apiKey: DIET_API_KEY, // Use DIET_API_KEY here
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
          apiKey: DIET_API_KEY, // Use DIET_API_KEY here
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
        protein,    // Protein in grams
        carbs,      // Carbs in grams
        calories,   // Calories in kcal
        fiber,      // New field - fiber in grams
        fat,        // Adding fat field to capture the fat value
        foods,      // Capture foods array if present
        extraData 
      } = req.body;
      
      // Validate required fields
      if (!mealType || !mealId || !servings || !eatenAt) {
        return res.status(400).json({ error: 'mealType, mealId, servings, and eatenAt are required.' });
      }
  
      // Log the meal data being saved for debugging
      console.log('Saving meal with fat content:', fat);
      
      // Format nutrition values to one decimal place
      const formatValue = (value) => {
        if (value === null || value === undefined) return null;
        return parseFloat(parseFloat(value).toFixed(1));
      };
      
      const logData = {
        mealType,            // e.g., "breakfast", "lunch", "dinner", "snack"
        mealId,              // could be a reference to a recipe or product
        servings,            // number of servings consumed
        eatenAt,             // when the meal was eaten (ISO string)
        protein: formatValue(protein),    // Format to one decimal
        carbs: formatValue(carbs),        // Format to one decimal
        calories: formatValue(calories),  // Format to one decimal
        fat: formatValue(fat),            // Format to one decimal
        foods: Array.isArray(foods) ? foods.map(food => ({
          ...food,
          nutrients: food.nutrients ? {
            calories: formatValue(food.nutrients.calories),
            protein: formatValue(food.nutrients.protein),
            carbs: formatValue(food.nutrients.carbs),
            fat: formatValue(food.nutrients.fat)
          } : food.nutrients
        })) : [],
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
    
    console.log(`Fetching meal logs for user ${uid}${date ? ` for date ${date}` : ''}`);
    
    // Use a simple query with no complex filters to avoid index errors
    let query = firestore
      .collection('users')
      .doc(uid)
      .collection('mealLogs');
    
    // Only apply simple ordering, no date filtering in the query
    const snapshot = await query.get();
    
    // Get all logs
    let mealLogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log(`Retrieved ${mealLogs.length} total meal logs`);
    
    // If date is provided, filter in memory
    if (date) {
      console.log(`Filtering by date: ${date}`);
      
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      
      console.log(`Date range: ${startDate.toISOString()} to ${endDate.toISOString()}`);
      
      mealLogs = mealLogs.filter(log => {
        if (!log.eatenAt) {
          console.log(`Log ${log.id} has no eatenAt date`);
          return false;
        }
        
        try {
          const logDate = new Date(log.eatenAt);
          const isSameDate = logDate.toISOString().split('T')[0] === date;
          
          if (isSameDate) {
            console.log(`Log ${log.id} matches date ${date}`);
          }
          
          return isSameDate;
        } catch (e) {
          console.log(`Error parsing date ${log.eatenAt} for log ${log.id}:`, e);
          return false;
        }
      });
      
      console.log(`Found ${mealLogs.length} logs for date ${date}`);
    }
    
    res.status(200).json(mealLogs);
  } catch (error) {
    console.error('Error fetching meal logs:', error);
    res.status(500).json({ error: error.message });
  }
});

// ADD NEW ENDPOINT: Get all meal logs without any filtering
router.get('/mealLog/all', async (req, res) => {
  try {
    const uid = req.user.uid;
    
    // Simple query with no complex filters that might require special indexes
    const snapshot = await firestore
      .collection('users')
      .doc(uid)
      .collection('mealLogs')
      .get();
    
    const mealLogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log(`Returning ${mealLogs.length} meal logs for user ${uid}`);
    
    res.status(200).json(mealLogs);
  } catch (error) {
    console.error('Error fetching all meal logs:', error);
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

// GET /api/diet/nutrition/search
// Search for food and get nutrition information
router.get('/nutrition/search', async (req, res) => {
  const query = req.query.query || '';
  
  if (!query) {
    return res.status(400).json({ error: 'Search query is required' });
  }
  
  try {
    console.log(`Searching for food with query: ${query}`);
    
    // Search for food items matching the query
    const response = await axios.get('https://api.spoonacular.com/food/ingredients/search', {
      params: {
        query,
        apiKey: DIET_API_KEY, // Use DIET_API_KEY here
        number: 5, // Limit results to 5 items
        metaInformation: true,
      },
    });
    
    console.log(`Found ${response.data.results?.length || 0} results for "${query}"`);
    res.status(200).json(response.data);
  } catch (error) {
    console.error('Error searching for food:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to search for food', details: error.message });
  }
});

// GET /api/diet/nutrition/information/:id
// Get detailed nutrition information for a specific ingredient
router.get('/nutrition/information/:id', async (req, res) => {
  const { id } = req.params;
  const amount = req.query.amount || 100;
  const unit = req.query.unit || 'g';
  
  if (!id) {
    return res.status(400).json({ error: 'Ingredient ID is required' });
  }
  
  try {
    console.log(`Fetching nutrition for ingredient ID: ${id}, amount: ${amount}${unit}`);
    
    const response = await axios.get(`https://api.spoonacular.com/food/ingredients/${id}/information`, {
      params: {
        apiKey: DIET_API_KEY, // Use DIET_API_KEY here
        amount,
        unit,
      },
    });
    
    // Extract relevant nutrition information
    const { name, nutrition } = response.data;
    const nutrients = nutrition.nutrients.reduce((acc, nutrient) => {
      acc[nutrient.name.toLowerCase()] = {
        amount: nutrient.amount,
        unit: nutrient.unit
      };
      return acc;
    }, {});
    
    // Format the response to include only the data we need with one decimal place
    const formatValue = (value) => parseFloat(parseFloat(value || 0).toFixed(1));
    
    const nutritionData = {
      id,
      name,
      calories: formatValue(nutrients.calories?.amount),
      protein: formatValue(nutrients.protein?.amount),
      carbs: formatValue(nutrients.carbohydrates?.amount),
      fat: formatValue(nutrients.fat?.amount),
      amount,
      unit,
    };
    
    console.log(`Successfully retrieved nutrition data for ${name}`);
    res.status(200).json(nutritionData);
  } catch (error) {
    console.error('Error fetching ingredient information:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to fetch ingredient information', details: error.message });
  }
});

module.exports = router;
