import mongoose from 'mongoose';

const MongoConfig = {
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce',
  options: {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  },
};

export const connectMongo = async (): Promise<void> => {
  try {
    await mongoose.connect(MongoConfig.uri, MongoConfig.options);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

export default MongoConfig;