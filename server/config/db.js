const path = require('path');
const dns = require('dns');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');

const connectDB = async () => {
  const rawUri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/hr_payroll_db';

  if (rawUri.startsWith('mongodb+srv://')) {
    // Windows Node.js c-ares resolver sometimes fails SRV lookups on local ISP DNS
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  try {
    const conn = await mongoose.connect(rawUri, {
      dbName: 'hr_payroll_db',
      serverSelectionTimeoutMS: 10000,
    });
    const isAtlas = rawUri.includes('mongodb+srv://') || !rawUri.includes('127.0.0.1');
    console.log(
      `MongoDB Connected (${isAtlas ? 'Atlas / Remote' : 'Local'}): ${conn.connection.host} / DB: ${conn.connection.name}`
    );
    return conn;
  } catch (err) {
    console.error(`MongoDB Connection Error: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
