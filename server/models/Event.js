// server/models/Event.js
const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
    // --- Scraped Data [cite: 10-22] ---
    title: { type: String, required: true },
    date: { type: Date, required: true },
    venue: { type: String },
    address: { type: String },
    city: { type: String, default: 'Sydney' }, // Assignment focuses on Sydney [cite: 4]
    description: { type: String },
    category: { type: String },
    imageUrl: { type: String },
    source: { type: String, required: true }, // e.g., 'Eventbrite'
    originalUrl: { type: String, required: true, unique: true }, // unique prevents duplicates [cite: 22]

    // --- System Fields [cite: 23, 63] ---
    lastScraped: { type: Date, default: Date.now },
    status: {
        type: String,
        enum: ['new', 'updated', 'inactive', 'imported'], // [cite: 66-69]
        default: 'new'
    },

    // --- Admin/Import Fields [cite: 62] ---
    importedAt: { type: Date },
    importedBy: { type: String }, // User ID or Email
    importNotes: { type: String }
});

module.exports = mongoose.model('Event', EventSchema);