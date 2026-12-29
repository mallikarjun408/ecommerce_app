import mongoose from 'mongoose';

const MongoConfig = {
  uri: process.env.MONGODB_URI || (process.env.VERCEL ? '' : 'mongodb://localhost:27017/ecommerce'),
  options: {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  },
};

let connection: Promise<void> | null = null;

// Cached so that warm serverless invocations reuse one connection; a failure is retried next time.
export const connectMongo = (): Promise<void> => {
  if (!MongoConfig.uri) return Promise.reject(new Error('MONGODB_URI must be configured'));
  if (connection && mongoose.connection.readyState === 0) connection = null;
  connection ??= mongoose.connect(MongoConfig.uri, MongoConfig.options).then(
    () => console.log('MongoDB connected successfully'),
    (error) => {
      connection = null;
      console.error('MongoDB connection error:', error);
      throw error;
    },
  );
  return connection;
};

export default MongoConfig;