// routes/diet.js
const express = require('express');
const axios = require('axios');
const router = express.Router();

// GET /api/diet/recipes?query=pasta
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

module.exports = router;
