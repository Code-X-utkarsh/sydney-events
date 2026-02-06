const Event = require('../models/Event');
const { exec } = require('child_process');
const path = require('path');

// @desc    Get all events
// @route   GET /api/events
const getEvents = async (req, res) => {
    try {
        const events = await Event.find().sort({ lastScraped: -1, date: 1 });
        res.json(events);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Import event to platform
// @route   POST /api/events/:id/import
const importEvent = async (req, res) => {
    const { importedBy, importNotes } = req.body;

    try {
        const event = await Event.findByIdAndUpdate(
            req.params.id,
            {
                status: 'imported',
                importedAt: new Date(),
                importedBy: importedBy || 'Admin',
                importNotes: importNotes || ''
            },
            { new: true }
        );

        if (!event) return res.status(404).json({ msg: 'Event not found' });
        res.json(event);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Trigger The Real Scraper Script
// @route   POST /api/events/scrape
// @desc    Trigger The Real Scraper Script
// @route   POST /api/events/scrape
const scrapeEvents = async (req, res) => {
    console.log("Received Scrape Request...");

    try {
        // --- UPDATED PATH (Added /scripts/) ---
        // 1. __dirname is 'server/controllers'
        // 2. '../../' goes to root 'sydney-event-scraper'
        // 3. 'scraper/scripts/scrapeEvents.js' points to your file
        const scriptPath = path.join(__dirname, '../../scraper/scripts/scrapeEvents.js');

        console.log(`Targeting script at: ${scriptPath}`);

        exec(`node "${scriptPath}"`, (error, stdout, stderr) => {
            if (error) {
                console.error(`Scraper Error: ${error.message}`);
                return res.status(500).json({ msg: 'Scraper failed', error: error.message });
            }

            if (stderr) {
                console.error(`Scraper Stderr: ${stderr}`);
            }

            console.log(`Scraper Output: ${stdout}`);

            res.json({
                msg: 'Scraper finished successfully',
                details: stdout
            });
        });

    } catch (err) {
        console.error("Controller Error:", err.message);
        res.status(500).send('Server Error');
    }
};

// --- DELETE & UPDATE ---

const deleteEvent = async (req, res) => {
    try {
        await Event.findByIdAndDelete(req.params.id);
        res.json({ message: 'Event removed' });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

const updateEvent = async (req, res) => {
    try {
        const updatedEvent = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(updatedEvent);
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

module.exports = { getEvents, deleteEvent, updateEvent, importEvent, scrapeEvents };