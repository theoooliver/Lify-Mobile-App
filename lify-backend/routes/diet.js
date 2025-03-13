// routes/diet.js
const express = require('express');
const axios = require('axios');
const router = express.Router();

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


module.exports = router;
