const express = require('express');
const cors = require('cors');
const applicationRoutes = require('./routes/applicationRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Allow requests from the React dev server
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// Simple health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'HackTrack API is running',
  });
});

app.use('/api/applications', applicationRoutes);

// Catch unknown routes and pass errors to the central error handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
