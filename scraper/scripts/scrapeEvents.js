import puppeteer from 'puppeteer';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Fix path for .env file
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Try to load .env from root or server folder
dotenv.config({ path: join(__dirname, '../../.env') });
dotenv.config({ path: join(__dirname, '../../server/.env') });

// Schema Definition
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
    status: { type: String, default: 'new' },
    lastScrapedAt: { type: Date, default: Date.now }
});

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
    console.log("Connected to MongoDB");

    // PRODUCTION BROWSER CONFIG
    const browser = await puppeteer.launch({
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--disable-gpu',
            '--single-process'
        ]
    });

    let totalEvents = 0;

    try {
        const page = await browser.newPage();

        // 1. Block heavy media to speed up loading
        await page.setRequestInterception(true);
        page.on('request', (req) => {
            if (['image', 'stylesheet', 'font', 'media'].includes(req.resourceType())) {
                req.abort();
            } else {
                req.continue();
            }
        });

        // 2. Set generic User Agent
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36');

        for (const target of SCRAPE_TARGETS) {
            console.log(`Navigating to: ${target.url}`);

            try {
                await page.goto(target.url, {
                    waitUntil: 'domcontentloaded',
                    timeout: 60000
                });

                // 3. AUTO-SCROLL to trigger lazy loaded events
                console.log("Scrolling to load events...");
                await page.evaluate(async () => {
                    await new Promise((resolve) => {
                        let totalHeight = 0;
                        const distance = 100;
                        const timer = setInterval(() => {
                            const scrollHeight = document.body.scrollHeight;
                            window.scrollBy(0, distance);
                            totalHeight += distance;

                            // Stop scrolling after a bit to save time
                            if (totalHeight >= 2000) {
                                clearInterval(timer);
                                resolve();
                            }
                        }, 100);
                    });
                });

                // Wait a moment for items to render after scroll
                await new Promise(resolve => setTimeout(resolve, 3000));

                console.log("Page scrolled. Extracting data...");

                // 4. Extract Data using BROAD selectors
                const events = await page.evaluate((source, city) => {
                    // Try multiple common Eventbrite selectors
                    const cards = document.querySelectorAll('div.event-card, section.event-card-details, article, [data-testid="search-event-card"]');
                    const data = [];

                    cards.forEach(card => {
                        // Broad search inside the card for title and link
                        const titleEl = card.querySelector('h2, h3, div[data-testid="event-card-title"]');
                        const linkEl = card.querySelector('a.event-card-link, a');
                        const dateEl = card.querySelector('p, div[data-testid="event-card-date"]');
                        const locEl = card.querySelector('div[data-testid="event-card-location"]');
                        const imgEl = card.querySelector('img');

                        if (titleEl && linkEl) {
                            data.push({
                                title: titleEl.innerText.trim(),
                                date: dateEl ? dateEl.innerText.trim() : new Date(),
                                venue: locEl ? locEl.innerText.trim() : city,
                                city: city,
                                description: "Imported via Scraper",
                                category: "General",
                                source: source,
                                originalUrl: linkEl.href,
                                imageUrl: imgEl ? imgEl.dataset.src || imgEl.src : "https://via.placeholder.com/400x200", // Handle lazy loaded images
                                status: 'new',
                                lastScrapedAt: new Date()
                            });
                        }
                    });
                    return data;
                }, target.source, target.city);

                console.log(`Found ${events.length} events on page.`);

                // Upsert to DB
                for (const ev of events) {
                    // Simple validation
                    if(ev.title && ev.originalUrl.includes('http')) {
                        await Event.findOneAndUpdate(
                            { originalUrl: ev.originalUrl },
                            { $set: ev },
                            { upsert: true, new: true }
                        );
                    }
                }
                totalEvents += events.length;

            } catch (err) {
                console.error(`Failed to scrape ${target.url}:`, err.message);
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

// Run if called directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    scrapeEventbrite();
}

export { scrapeEventbrite };