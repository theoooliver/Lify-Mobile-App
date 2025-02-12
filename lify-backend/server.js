// server.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
require('dotenv').config();

// Import the Firebase Admin instance from your configuration file
const admin = require('./config/firebase');

// Import your route modules
const workoutsRouter = require('./routes/workouts');
const exercisesRouter = require('./routes/exercises');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(cors());

// Middleware: Verify Firebase ID Token for protected endpoints
async function verifyToken(req, res, next) {
  // Expect the token in the Authorization header in the format "Bearer <token>"
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided or wrong format.' });
  }

  const token = authHeader.split('Bearer ')[1];

  try {
    // Verify the token with Firebase Admin SDK
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken; // Attach the decoded token to the request
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

// Protected routes: Workouts require authentication
app.use('/api/workouts', verifyToken, workoutsRouter);

// Public (or optionally protected) routes: Exercises
app.use('/api/exercises', exercisesRouter);

// Optionally, add additional routes (e.g., user registration) here

// Start the server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

// Export the app (useful if you want to import it elsewhere)
module.exports = app;
