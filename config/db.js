const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the configured MONGO_URI.
 */
const connectDB = async () => {
  const mongoUri =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fsd_mt2_ecommerce';
  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
};

module.exports = connectDB;
