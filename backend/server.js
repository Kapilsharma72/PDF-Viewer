import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import uploadRoutes from './src/routes/uploadRoutes.js';
import extractRoutes from './src/routes/extractRoutes.js';
import invoiceRoutes from './src/routes/invoiceRoutes.js';
import errorHandler from './src/middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

import morgan from 'morgan';

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Add request logging middleware
app.use(morgan('combined'));

// Routes
app.use('/api/upload', uploadRoutes);
app.use('/api/extract', extractRoutes);
app.use('/api/invoices', invoiceRoutes);

import fs from 'fs';
import path from 'path';

// Error handling
app.use(errorHandler);

// Ensure 'uploads' directory exists at server startup
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
  console.log(`Created uploads directory at ${uploadDir}`);
}

// Global error logging middleware
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

import http from 'http';

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  // Removed useUnifiedTopology as deprecated
})
.then(() => {
  console.log('✅ Connected to MongoDB Atlas');

  // Add MongoDB connection event listeners
  const db = mongoose.connection;
  db.on('error', (err) => {
    console.error('MongoDB connection error:', err);
  });
  db.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });
  db.on('reconnected', () => {
    console.log('MongoDB reconnected');
  });

  // Create HTTP server and increase timeouts
  const server = http.createServer(app);

  // Increase server timeouts (e.g., 5 minutes)
  server.setTimeout(5 * 60 * 1000);
  server.headersTimeout = 6 * 60 * 1000;

  // Server-level error event listeners
  server.on('error', (err) => {
    console.error('Server error:', err);
  });
  process.on('uncaughtException', (err) => {
    console.error('Uncaught exception:', err);
  });
  process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled rejection at:', promise, 'reason:', reason);
  });

  // Fallback route for unmatched /api/upload requests
  app.all('/api/upload/*', (req, res) => {
    res.status(404).json({ error: 'Not Found' });
  });

  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
})
.catch((err) => {
  console.error('❌ MongoDB connection error:', err);
  process.exit(1);
});
