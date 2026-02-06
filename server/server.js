const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const emailRoutes = require('./routes/email');
const cron = require('node-cron');          // <--- NEW: Import Cron
const { exec } = require('child_process');  // <--- NEW: Import Exec
const path = require('path');               // <--- NEW: Import Path
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect Database
connectDB();

// Define Routes
app.use('/api/email-capture', emailRoutes);
app.use('/api/events', require('./routes/events'));

// --- AUTOMATION SCHEDULER (Run Every 12 Hours) ---
// The pattern '0 */12 * * *' runs at minute 0 of every 12th hour.
cron.schedule('0 */12 * * *', () => {
    console.log('⏰ Running Scheduled Scrape...');

    // Define path to scraper script relative to server.js
    // Go up one level (..) to root, then into scraper/scripts/
    const scriptPath = path.join(__dirname, '../scraper/scripts/scrapeEvents.js');

    exec(`node "${scriptPath}"`, (error, stdout, stderr) => {
        if (error) {
            console.error(`Scheduled Scrape Error: ${error.message}`);
            return;
        }

        if (stderr) {
            console.error(`Scheduled Scrape Stderr: ${stderr}`);
        }

        console.log(`Scheduled Scrape Output: ${stdout}`);
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));