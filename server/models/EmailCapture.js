const mongoose = require('mongoose');

const EmailCaptureSchema = new mongoose.Schema({
    email: { type: String, required: true },
    consent: { type: Boolean, default: false },
    eventId: { type: String, required: true }, // Links to the specific event
    eventTitle: String, // Optional: helps you see which event they wanted
    capturedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('EmailCapture', EmailCaptureSchema);