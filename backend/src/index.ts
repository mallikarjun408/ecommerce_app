import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import adminRoutes from './routes/admin.routes';
import { connectMongo } from './config/mongo';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Connect to MongoDB
connectMongo().catch(err => {
  console.error('Failed to connect to MongoDB:', err);
  process.exit(1);
});

// Admin routes
app.use('/api/v1/admin', adminRoutes);

// Health check
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/v1/health`);
});
