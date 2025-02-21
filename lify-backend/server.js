// server.js
const express = require('express');
const { json } = require('body-parser');
const cors = require('cors');
require('dotenv').config();

// Import the Firebase Admin instance from your configuration file
const admin = require('./config/firebase'); // This file should be converted too if needed

// Import your route modules
const workoutsRouter = require('./routes/workouts');
const exercisesRouter = require('./routes/exercises');
const authRoutes = require('./routes/auth'); 
const seedRoutes = require('./routes/seed');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(json());
app.use(cors());

// Middleware: Verify Firebase ID Token for protected endpoints
async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided or wrong format.' });
  }
  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

// Mount the auth routes (e.g., registration endpoint) under /api
app.use('/api', authRoutes);

// Protected routes: Workouts require authentication
app.use('/api/workouts', verifyToken, workoutsRouter);
app.use('/api/seed-exercises', seedRoutes);

// Public routes: Exercises
app.use('/api/exercises', exercisesRouter);


app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on port ${port}`);
});

module.exports = app;
