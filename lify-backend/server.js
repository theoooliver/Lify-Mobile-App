// server.js
const express = require('express');
const { json } = require('body-parser');
const cors = require('cors');
require('dotenv').config();

const admin = require('./config/firebase'); // Firebase Admin instance

// Import your route modules
const authRoutes = require('./routes/admin/auth');
const seedRoutes = require('./routes/admin/seed');
const dietRouter = require('./routes/diet/diet');
const workoutsRouter = require('./routes/workout/workouts');
const exercisesRouter = require('./routes/workout/exercises');
const runningRouter = require('./routes/running/running');
const runGoogleRouter = require('./routes/running/run-google');
const sessionRouter = require('./routes/workout/sessions');
const verifyToken = require('./middleware/verifyToken');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(json());
app.use(cors());

// Mount the routes
app.use('/api/auth', authRoutes); // Admin routes
app.use('/api/seed-exercises', seedRoutes); // Admin routes
app.use('/api/diet', verifyToken, dietRouter); // Diet routes
app.use('/api/workouts', verifyToken, workoutsRouter); // Workout routes
app.use('/api/exercises', exercisesRouter); // Public exercises route
app.use('/api/running', verifyToken, runningRouter); // Running routes
app.use('/api/run-google', verifyToken, runGoogleRouter); // google run (route generation)
app.use('/api/workout-sessions', verifyToken, sessionRouter); // Workout session routes

app.listen(port, '0.0.0.0', () => {
  console.log(`Server running on port ${port}`);
});

module.exports = app;
