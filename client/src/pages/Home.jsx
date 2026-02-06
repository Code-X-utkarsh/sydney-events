import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Search, CalendarDays, LayoutDashboard, LogOut, Loader2, MapPin, Calendar, Github, Twitter } from 'lucide-react';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import HeroSection from '../components/HeroSection';
import { auth, googleProvider } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { signOut, signInWithPopup } from 'firebase/auth';
import TicketModal from '../components/TicketModal';
import API_URL from '../apiConfig'; // <--- NEW IMPORT

// --- SMART CATEGORY CONFIGURATION ---
const CATEGORY_KEYWORDS = {
    Music: ["music", "concert", "live", "band", "dj", "jazz", "rock", "performance", "song", "orchestra", "gig"],
    Tech: ["tech", "code", "coding", "software", "developer", "hackathon", "ai", "data", "cyber", "robot", "startups"],
    Social: ["social", "meetup", "party", "drink", "network", "community", "gathering", "dinner", "brunch", "gala"],
    Art: ["art", "exhibition", "gallery", "museum", "paint", "design", "creative", "workshop", "sculpture"]
};

const Home = () => {
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [user] = useAuthState(auth);
    const navigate = useNavigate();

    // Modal State
    const [ticketEvent, setTicketEvent] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                // <--- UPDATED: Using API_URL variable
                const res = await axios.get(`${API_URL}/api/events`);
                setEvents(res.data);
            } catch (error) {
                console.error("Error:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchEvents();
    }, []);

    // --- SMART FILTER LOGIC ---
    const filtered = useMemo(() => {
        return events.filter((event) => {
            const searchLower = search.toLowerCase();
            const matchesSearch = !search ||
                event.title.toLowerCase().includes(searchLower) ||
                (event.description && event.description.toLowerCase().includes(searchLower)) ||
                (event.venue && event.venue.toLowerCase().includes(searchLower));

            let matchesCategory = true;
            if (selectedCategory !== "All") {
                const keywords = CATEGORY_KEYWORDS[selectedCategory] || [selectedCategory.toLowerCase()];

                const titleMatch = keywords.some(keyword => event.title.toLowerCase().includes(keyword));
                const descMatch = event.description && keywords.some(keyword => event.description.toLowerCase().includes(keyword));
                const exactCatMatch = event.category && event.category.toLowerCase() === selectedCategory.toLowerCase();

                matchesCategory = titleMatch || descMatch || exactCatMatch;
            }

            return matchesSearch && matchesCategory;
        });
    }, [events, search, selectedCategory]);

    const handleLogout = () => signOut(auth);

    const handleAdminSignIn = async () => {
        try {
            await signInWithPopup(auth, googleProvider);
            navigate('/admin');
        } catch (error) { console.error(error); }
    };

    const handleGetTickets = (event) => {
        setTicketEvent(event);
        setIsModalOpen(true);
    };

    return (
        <div className="min-h-screen flex flex-col bg-background font-sans text-foreground">
            <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
                <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                    <Link to="/" className="flex items-center gap-2">
                        <CalendarDays className="h-6 w-6 text-[hsl(var(--accent))]" />
                        <span className="text-xl font-bold tracking-tight">Sydney Events</span>
                    </Link>
                    <div className="flex items-center gap-4">
                        {user ? (
                            <>
                                <Link to="/admin"><Button variant="ghost" size="sm" className="gap-2"><LayoutDashboard className="h-4 w-4" /> Dashboard</Button></Link>
                                <Button variant="ghost" size="sm" onClick={handleLogout}><LogOut className="h-4 w-4" /></Button>
                            </>
                        ) : (
                            <Button variant="outline" size="sm" onClick={handleAdminSignIn}>Sign In</Button>
                        )}
                    </div>
                </nav>
            </header>

            <HeroSection />

            <main className="flex-1 mx-auto max-w-7xl px-6 py-16 w-full" id="events-grid">
                <div className="mb-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                    <div className="relative max-w-lg flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input placeholder="Search events..." className="pl-10 h-12 text-lg" value={search} onChange={(e) => setSearch(e.target.value)}/>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                        {["All", "Music", "Tech", "Social", "Art"].map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                                    selectedCategory === cat
                                        ? "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                                        : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {filtered.length > 0 ? (
                            filtered.map(event => (
                                <article key={event._id} className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-all hover:border-[hsl(var(--accent))]/50 hover:shadow-lg">
                                    <div className="relative aspect-[3/2] overflow-hidden">
                                        <img src={event.imageUrl} alt={event.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                        <div className="absolute top-3 left-3">
                                            <Badge className="bg-white/90 text-black backdrop-blur-sm shadow-sm">{event.source || "Event"}</Badge>
                                        </div>
                                        {event.category && (
                                            <div className="absolute top-3 right-3">
                                                <Badge variant="secondary" className="backdrop-blur-sm shadow-sm">{event.category}</Badge>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-1 flex-col gap-3 p-5">
                                        <h3 className="text-lg font-bold leading-tight text-foreground line-clamp-2" title={event.title}>{event.title}</h3>

                                        <div className="flex flex-col gap-1.5">
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <Calendar className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                                                <span>{new Date(event.date).toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'})}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <MapPin className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                                                <span className="truncate">{event.venue || event.city}</span>
                                            </div>
                                        </div>

                                        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                                            {event.description || "No description available."}
                                        </p>

                                        <div className="mt-auto flex items-center justify-between pt-4 border-t border-border/50">
                                            <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{event.source}</span>
                                            <Button
                                                size="sm"
                                                className="bg-[hsl(var(--accent))] hover:bg-[hsl(var(--accent))]/90"
                                                onClick={() => handleGetTickets(event)}
                                            >
                                                Get Tickets
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            ))
                        ) : (
                            <div className="col-span-full text-center py-20 text-muted-foreground">
                                <p>No events found for "{selectedCategory}"</p>
                                <Button variant="link" onClick={() => setSelectedCategory('All')}>Clear Filters</Button>
                            </div>
                        )}
                    </div>
                )}

                <TicketModal
                    event={ticketEvent}
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                />

            </main>

            <footer className="border-t border-border bg-secondary/30 mt-auto">
                <div className="mx-auto max-w-7xl px-6 py-8">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                                <CalendarDays className="h-5 w-5 text-[hsl(var(--accent))]" />
                                <span className="font-bold text-lg">Sydney Events</span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                Aggregating the best events from around Sydney.
                            </p>
                        </div>

                        <div className="flex items-center gap-6">
                            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">About</a>
                            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Privacy</a>
                            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Contact</a>
                            <div className="flex gap-4 border-l border-border pl-6 ml-2">
                                <a href="#" className="text-muted-foreground hover:text-[hsl(var(--accent))] transition-colors"><Github className="h-4 w-4" /></a>
                                <a href="#" className="text-muted-foreground hover:text-blue-400 transition-colors"><Twitter className="h-4 w-4" /></a>
                            </div>
                        </div>
                    </div>
                    <div className="mt-8 pt-8 border-t border-border text-center text-xs text-muted-foreground">
                        &copy; {new Date().getFullYear()} Sydney Events Aggregator. All rights reserved.
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Home;