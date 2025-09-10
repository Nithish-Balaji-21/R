import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-ration-360';
    
    // Check if MongoDB URI is placeholder
    if (mongoUri.includes('<username>') || mongoUri.includes('<password>')) {
      console.log('⚠️  MongoDB URI contains placeholders. Please update .env file with actual credentials.');
      console.log('📖 See DATABASE_SETUP.md for instructions');
      console.log('🚀 Starting in test mode without database...');
      return;
    }
    
    const options = {
      autoIndex: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    };

    const conn = await mongoose.connect(mongoUri, options);
    
    console.log(`🗄️  MongoDB Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);
    
    // Handle connection events
    mongoose.connection.on('error', (err: Error) => {
      console.error('❌ MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('⚠️  MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB reconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('🔻 MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Error connecting to MongoDB:', error);
    console.log('💡 Tip: Check DATABASE_SETUP.md for MongoDB setup instructions');
    console.log('🚀 Starting server in test mode without database...');
    // Don't exit, allow server to start without database for testing
  }
};
