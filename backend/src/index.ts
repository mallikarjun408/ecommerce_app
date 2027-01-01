import './load-env';
import cors from 'cors';
import express from 'express';
import { controllers, middleware, routers } from './container';
import { errorHandler } from './middleware/error.middleware';

const app = express();

// Middleware
// Any origin is acceptable because access uses a bearer token, not cookies.
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const { database, limitLogin, requireAdmin, requireCustomer } = middleware;

app.get('/api/v1/admin/auth/config', controllers.adminAuth.googleConfig);
app.post('/api/v1/admin/login', database, limitLogin, controllers.adminAuth.login);
app.use('/api/v1/admin', requireAdmin, database, routers.admin);
app.use('/api/v1/catalog', database, routers.catalog);
app.use('/api/v1/customer', requireCustomer, database, routers.customer);

// Health check
app.get('/api/v1/health', database, (_req, res) => {
  res.json({ success: true, message: 'API is running and the database is connected' });
});

// 404 handler
app.use('*', (_req, res) => {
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
