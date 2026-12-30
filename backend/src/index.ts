import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config();
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import adminRoutes from './routes/admin.routes';
import catalogRoutes from './routes/catalog.routes';
import { connectMongo } from './config/mongo';
import { googleConfig, limitLogin, login, requireAdmin } from './middleware/auth.middleware';
import { errorHandler } from './middleware/error.middleware';
import { requireCustomer } from './middleware/customer-auth.middleware';
import customerRoutes from './routes/customer.routes';

const app = express();

// Middleware
// Any origin is acceptable because access uses a bearer token, not cookies.
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const database = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await connectMongo();
    next();
  } catch {
    res.status(503).json({ success: false, message: 'Database is unavailable.' });
  }
};

app.get('/api/v1/admin/auth/config', googleConfig);
app.post('/api/v1/admin/login', database, limitLogin, login);
app.use('/api/v1/admin', requireAdmin, database, adminRoutes);
app.use('/api/v1/catalog', database, catalogRoutes);
app.use('/api/v1/customer', requireCustomer, database, customerRoutes);

// Health check
app.get('/api/v1/health', database, (req, res) => {
  res.json({ success: true, message: 'API is running and the database is connected' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handler
app.use(errorHandler);

// Vercel serves the exported app itself.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/v1/health`);
  });
}

export default app;
