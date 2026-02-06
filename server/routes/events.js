// routes/events.js
const express = require('express');
const router = express.Router();
const {
    getEvents,
    deleteEvent,
    updateEvent,
    scrapeEvents, // <--- New
    importEvent   // <--- New
} = require('../controllers/eventController');

router.get('/', getEvents);
router.post('/scrape', scrapeEvents);      // Frontend calls: axios.post('.../scrape')
router.post('/:id/import', importEvent);   // Frontend calls: axios.post('.../:id/import')
router.put('/:id', updateEvent);
router.delete('/:id', deleteEvent);

module.exports = router;