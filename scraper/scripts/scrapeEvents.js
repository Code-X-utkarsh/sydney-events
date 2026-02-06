import puppeteer from 'puppeteer';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs'; // Import fs to read JSON if needed directly

// Fix path for .env file
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Try to load .env from root or server folder
dotenv.config({ path: join(__dirname, '../../.env') });
dotenv.config({ path: join(__dirname, '../../server/.env') });

// Connect to DB (Import your model schema structure here or define inline)
// For simplicity in this script, we define a basic schema inline if not importing
const eventSchema = new mongoose.Schema({
    title: String,
    date: Date,
    venue: String,
    city: String,
    category: String,
    description: String,
    imageUrl: String,
    source: String,
    originalUrl: { type: String, unique: true },
    status: { type: String, default: 'new' }, // new, updated, imported
    lastScrapedAt: { type: Date, default: Date.now }
});

// Prevent OverwriteModelError
const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);

const SCRAPE_TARGETS = [
    {
        url: 'https://www.eventbrite.com.au/d/australia--sydney/events--this-week/',
        city: 'Sydney',
        source: 'Eventbrite'
    }
];

const scrapeEventbrite = async () => {
    console.log("Starting Scraper Job...");

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is missing in environment variables.");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for Scraping");

    // PRODUCTION CONFIGURATION
    const browser = await puppeteer.launch({
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage', // Vital for Render/Docker memory limits
            '--disable-accelerated-2d-canvas',
            '--disable-gpu',
            '--single-process' // Saves memory
        ]
    });

    let totalEvents = 0;

    try {
        const page = await browser.newPage();

        // --- OPTIMIZATION: Block Images, Fonts, CSS to speed up loading ---
        await page.setRequestInterception(true);
        page.on('request', (req) => {
            if (['image', 'stylesheet', 'font', 'media'].includes(req.resourceType())) {
                req.abort(); // Block heavy assets
            } else {
                req.continue();
            }
        });

        // Set a realistic User Agent so we don't look like a bot
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36');

        for (const target of SCRAPE_TARGETS) {
            console.log(`Navigating to: ${target.url}`);

            try {
                // CHANGE: Wait only for DOMContentLoaded (faster) and increase timeout to 120s
                await page.goto(target.url, {
                    waitUntil: 'domcontentloaded',
                    timeout: 120000
                });

                // Wait a tiny bit for dynamic content (JS) to render cards
                await new Promise(resolve => setTimeout(resolve, 5000));

                console.log("Page loaded. Extracting data...");

                const events = await page.evaluate((source, city) => {
                    const cards = document.querySelectorAll('div.event-card-details, .SearchResultCardPrimary');
                    const data = [];

                    cards.forEach(card => {
                        // Selectors might change; try generic fallbacks
                        const titleEl = card.querySelector('h2, h3, .event-card__title');
                        const dateEl = card.querySelector('p, .event-card__date');
                        const linkEl = card.querySelector('a');
                        const locationEl = card.querySelector('.event-card__location');
                        const imageEl = card.querySelector('img');

                        if (titleEl && linkEl) {
                            data.push({
                                title: titleEl.innerText.trim(),
                                date: dateEl ? dateEl.innerText.trim() : new Date(),
                                venue: locationEl ? locationEl.innerText.trim() : city,
                                city: city,
                                description: "Imported via Scraper",
                                category: "General", // Logic to categorize could be added
                                source: source,
                                originalUrl: linkEl.href,
                                imageUrl: imageEl ? imageEl.src : "https://via.placeholder.com/400x200",
                                status: 'new',
                                lastScrapedAt: new Date()
                            });
                        }
                    });
                    return data;
                }, target.source, target.city);

                console.log(`Found ${events.length} events on page.`);

                // Upsert into Database
                for (const ev of events) {
                    await Event.findOneAndUpdate(
                        { originalUrl: ev.originalUrl },
                        { $set: ev },
                        { upsert: true, new: true }
                    );
                }
                totalEvents += events.length;

            } catch (err) {
                console.error(`Failed to scrape ${target.url}:`, err.message);
                // Continue to next target even if one fails
            }
        }

    } catch (error) {
        console.error("Critical Scraper Error:", error);
    } finally {
        await browser.close();
        await mongoose.disconnect();
        console.log(`Scraping finished. Total processed: ${totalEvents}`);
    }

    return totalEvents;
};

// Execute if run directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    scrapeEventbrite();
}

export { scrapeEventbrite };