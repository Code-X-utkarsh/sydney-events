# 📅 Sydney Events Aggregator

A full-stack **MERN** application that aggregates events from various sources (like Eventbrite), allows administrators to curate/import them, and displays them to the public via a modern, responsive interface.


---

## 🚀 Features

### 🔹 Public User Features
* **Browse Events:** View a curated list of events in Sydney.
* **Smart Search & Filters:** Filter by category (Music, Tech, Art), date, or keyword.
* **Responsive Design:** Fully optimized for mobile and desktop.
* **Ticket Modal:** View event details and get ticket links.

### 🛡️ Admin Dashboard (Protected)
* **Google OAuth:** Secure login via Firebase.
* **Role-Based Access:** Restricted access to whitelisted admin emails.
* **Web Scraper:** Automated Puppeteer script to scrape Eventbrite for fresh data.
* **Event Management:**
    * **Review Pipeline:** See "New" events found by the scraper.
    * **Import System:** One-click import to publish events to the live site.
    * **Status Tracking:** Tags for `New`, `Imported`, `Updated`, and `Inactive`.

---

## 🛠️ Tech Stack

* **Frontend:** React.js, Vite, Tailwind CSS, Lucide React.
* **Backend:** Node.js, Express.js.
* **Database:** MongoDB (Atlas).
* **Automation:** Puppeteer (Web Scraping).
* **Auth:** Firebase (Google Sign-In).
* **Deployment:** Vercel (Client), Render (Server/Scraper).

---
