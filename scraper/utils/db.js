const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../server/.env') });

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI, {
            // These options help prevent connection timeouts
            serverSelectionTimeoutMS: 30000,
            socketTimeoutMS: 45000,
        });
        console.log(`Scraper connected to MongoDB: ${conn.connection.host}`);
        return conn;
    } catch (err) {
        console.error('DB Connection Error:', err);
        process.exit(1);
    }
};

module.exports = connectDB;