const puppeteer = require('puppeteer');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../server/.env') });

// --- 1. Define Schema (Must match your Server Model) ---
const EventSchema = new mongoose.Schema({
    title: String,
    date: Date,
    venue: String,
    address: String,
    city: { type: String, default: 'Sydney' },
    description: String,
    category: { type: String, default: 'Other' },
    imageUrl: String,
    source: String,
    originalUrl: { type: String, unique: true },
    status: { type: String, default: 'new' }, // 'new', 'updated', 'inactive', 'imported'
    lastScraped: { type: Date, default: Date.now }
});

const Event = mongoose.model('Event', EventSchema);

const LIST_URL = 'https://www.eventbrite.com.au/d/australia--sydney/events--this-weekend/';

const delay = (ms) => new Promise(r => setTimeout(r, ms));

// Helper: Categorize based on keywords
const categorizeEvent = (title = '', description = '') => {
    const text = (title + ' ' + description).toLowerCase();
    if (text.match(/music|concert|band|dj|live|festival|rock|jazz|orchestra|gig|song/)) return 'Music';
    if (text.match(/tech|code|software|developer|ai|data|hackathon|startup|cyber|robot|web|cloud/)) return 'Tech';
    if (text.match(/art|exhibition|gallery|museum|paint|creative|design|sculpture|workshop/)) return 'Art';
    if (text.match(/social|party|meetup|networking|drink|dance|gala|community|brunch|dinner/)) return 'Social';
    return 'Other';
};

const scrapeEventbrite = async () => {
    console.log('--- STARTING SCRAPER PIPELINE: NEW/UPDATE/INACTIVE ---');

    await mongoose.connect(process.env.MONGO_URI);

    const browser = await puppeteer.launch({
        headless: true, // Must be TRUE for servers
        // Remove 'executablePath' so Puppeteer uses the installed Chromium
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage', // Helps prevent crashes in Docker/Render
            '--single-process' // Saves memory
        ]
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1400, height: 900 });

    // 1. Get List of Links
    console.log(`Navigating to ${LIST_URL}...`);
    await page.goto(LIST_URL, { waitUntil: 'networkidle2', timeout: 60000 });

    // Scroll to load more
    await page.evaluate(async () => {
        for (let i = 0; i < 6; i++) {
            window.scrollBy(0, 1200);
            await new Promise(r => setTimeout(r, 800));
        }
    });

    const scrapedLinks = await page.evaluate(() =>
        Array.from(new Set(Array.from(document.querySelectorAll('a[href*="/e/"]')).map(a => a.href.split('?')[0])))
    );

    console.log(`Found ${scrapedLinks.length} active events on the site.`);

    // Keep track of URLs found in this run to detect "Inactive" later
    const foundUrls = new Set();
    let stats = { new: 0, updated: 0, unchanged: 0, inactive: 0 };

    // 2. Process Each Event
    for (let i = 0; i < scrapedLinks.length; i++) {
        const url = scrapedLinks[i];
        foundUrls.add(url);

        console.log(`\n[${i + 1}/${scrapedLinks.length}] Processing...`);

        // Check DB for existing
        const existingEvent = await Event.findOne({ originalUrl: url });

        try {
            await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
            await delay(2000);

            // Scrape Data
            const data = await page.evaluate(() => {
                const res = { title: '', date: '', venue: '', description: '', image: '' };

                res.title = document.querySelector('h1')?.innerText || document.title.replace('| Eventbrite', '').trim();

                const timeEl = document.querySelector('time');
                if (timeEl) res.date = timeEl.getAttribute('datetime') || timeEl.innerText;
                if (!res.date) {
                    const text = document.body.innerText;
                    const m = text.match(/(Today|Tomorrow|Mon|Tue|Wed|Thu|Fri|Sat|Sun)[^\n]{0,40}/i);
                    if (m) res.date = m[0];
                }

                const venueEl = document.querySelector('[data-testid="event-venue"]');
                if (venueEl) res.venue = venueEl.innerText;

                const descEl = document.querySelector('[data-testid="description"]') || document.querySelector('.event-description__content');
                if (descEl) res.description = descEl.innerText.substring(0, 500);

                const img = document.querySelector('meta[property="og:image"]') || document.querySelector('img');
                if (img) res.image = img.content || img.src;

                return res.title ? res : null;
            });

            if (!data) {
                console.log('❌ Skipped (Failed to parse)');
                continue;
            }

            const category = categorizeEvent(data.title, data.description);
            const newDate = data.date ? new Date(data.date) : new Date();

            if (existingEvent) {
                // --- DETECT UPDATES ---
                // Check if key details changed
                const isDifferent =
                    existingEvent.title !== data.title ||
                    existingEvent.venue !== data.venue ||
                    existingEvent.date.getTime() !== newDate.getTime();

                if (isDifferent) {
                    await Event.updateOne({ _id: existingEvent._id }, {
                        title: data.title,
                        date: newDate,
                        venue: data.venue,
                        description: data.description,
                        category: category,
                        imageUrl: data.image,
                        lastScraped: new Date(),
                        status: 'updated' // Mark as updated
                    });
                    console.log('🔄 Updated Event');
                    stats.updated++;
                } else {
                    // Just update 'lastScraped' timestamp
                    await Event.updateOne({ _id: existingEvent._id }, { lastScraped: new Date() });
                    console.log('✅ Unchanged');
                    stats.unchanged++;
                }

            } else {
                // --- CREATE NEW ---
                await Event.create({
                    title: data.title,
                    date: newDate,
                    venue: data.venue,
                    address: data.address,
                    description: data.description,
                    category: category,
                    imageUrl: data.image || 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9',
                    source: 'Eventbrite',
                    originalUrl: url,
                    city: 'Sydney',
                    status: 'new'
                });
                console.log('✨ New Event Saved');
                stats.new++;
            }

        } catch (e) {
            console.log('❌ Error:', e.message);
        }
    }

    // 3. Detect Inactive Events
    // Any event in DB that is NOT 'inactive' AND was NOT found in 'foundUrls' this time
    console.log('\n--- Checking for Inactive Events ---');
    const allActiveEvents = await Event.find({ status: { $ne: 'inactive' } });

    for (const event of allActiveEvents) {
        if (!foundUrls.has(event.originalUrl)) {
            await Event.updateOne({ _id: event._id }, { status: 'inactive' });
            console.log(`⛔ Marked Inactive: ${event.title}`);
            stats.inactive++;
        }
    }

    console.log(`\n--- SCRAPE COMPLETE ---`);
    console.log(`New: ${stats.new} | Updated: ${stats.updated} | Inactive: ${stats.inactive} | Unchanged: ${stats.unchanged}`);

    await browser.close();
    await mongoose.connection.close();
    process.exit();
};

scrapeEventbrite();