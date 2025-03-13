// server.js
const express = require('express');
const { json } = require('body-parser');
const cors = require('cors');
require('dotenv').config();

const admin = require('./config/firebase'); // Firebase Admin instance

// Import your route modules
const workoutsRouter = require('./routes/workouts');
const exercisesRouter = require('./routes/exercises');
const authRoutes = require('./routes/auth'); 
const seedRoutes = require('./routes/seed');
const dietRouter = require('./routes/diet');

// Import verifyToken middleware from the new file
const verifyToken = require('./middleware/verifyToken');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(json());
app.use(cors());

// Mount the auth routes (these might be public, depending on your design)
app.use('/api', authRoutes);

// Protected routes: Workouts require authentication
app.use('/api/workouts', verifyToken, workoutsRouter);
app.use('/api/seed-exercises', seedRoutes);

// Public routes: Exercises
app.use('/api/exercises', exercisesRouter);
app.use('/api/diet', verifyToken, dietRouter);

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on port ${port}`);
});

module.exports = app;
