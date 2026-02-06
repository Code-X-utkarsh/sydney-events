const express = require('express');
const router = express.Router();
const EmailCapture = require('../models/EmailCapture');

// POST /api/email-capture
router.post('/', async (req, res) => {
    try {
        const { email, consent, eventId, eventTitle } = req.body;

        // Save to DB
        await EmailCapture.create({ email, consent, eventId, eventTitle });

        res.status(201).json({ message: 'Email saved successfully' });
    } catch (error) {
        console.error("Email capture failed:", error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;