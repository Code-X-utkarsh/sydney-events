import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import {
    RefreshCw, Loader2, Search, ExternalLink, X, MapPin,
    Calendar, LogOut, Filter, Import, CheckCircle, AlertCircle, Clock, Home
} from 'lucide-react';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import API_URL from '../apiConfig';

// --- HELPER COMPONENTS ---

const StatPill = ({ label, value, color }) => (
    <div className="flex items-center gap-2 text-sm border px-3 py-1 rounded-full bg-background">
        <span className="text-muted-foreground">{label}:</span>
        <span className={`font-bold ${color}`}>{value}</span>
    </div>
);

const StatusBadge = ({ status }) => {
    const styles = {
        new: "bg-blue-500/15 text-blue-600 border-blue-200 hover:bg-blue-500/25",
        updated: "bg-amber-500/15 text-amber-600 border-amber-200 hover:bg-amber-500/25",
        imported: "bg-green-500/15 text-green-600 border-green-200 hover:bg-green-500/25",
        inactive: "bg-red-500/15 text-red-600 border-red-200 hover:bg-red-500/25",
    };

    // Fallback for unknown statuses
    const activeStyle = styles[status] || "bg-gray-500/15 text-gray-600 border-gray-200";

    return (
        <Badge variant="outline" className={`${activeStyle} capitalize border px-2 py-0.5 shadow-sm`}>
            {status}
        </Badge>
    );
};

// --- MAIN COMPONENT ---

const AdminDashboard = () => {
    const [events, setEvents] = useState([]);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [isScraping, setIsScraping] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const navigate = useNavigate();

    // --- FILTER STATES ---
    const [search, setSearch] = useState("");
    const [dateStart, setDateStart] = useState("");
    const [dateEnd, setDateEnd] = useState("");
    const [filterLocation, setFilterLocation] = useState("all");
    const [filterStatus, setFilterStatus] = useState("all");

    const fetchEvents = async () => {
        try {
            // <--- UPDATED: Using API_URL variable
            const res = await axios.get(`${API_URL}/api/events`);
            setEvents(res.data);
        } catch (error) {
            console.error("Failed to fetch events", error);
        }
    };

    useEffect(() => { fetchEvents(); }, []);

    // --- ACTIONS ---

    const handleScrape = async () => {
        setIsScraping(true);
        try {
            // <--- UPDATED: Using API_URL variable
            await axios.post(`${API_URL}/api/events/scrape`);
            await fetchEvents();
        } catch (e) {
            console.error(e);
            alert("Scraping failed. Check console.");
        } finally {
            setIsScraping(false);
        }
    };

    const handleImport = async (eventId, e) => {
        if (e) e.stopPropagation();

        const notes = prompt("Enter optional import notes (e.g., 'Verified venue'):");
        if (notes === null) return;

        setIsImporting(true);
        try {
            const currentUser = auth.currentUser;
            const payload = {
                importedBy: currentUser?.email || "admin@platform.com",
                importNotes: notes
            };

            // <--- UPDATED: Using API_URL variable
            const res = await axios.post(`${API_URL}/api/events/${eventId}/import`, payload);

            // Optimistic Update
            setEvents(prev => prev.map(ev => ev._id === eventId ? res.data : ev));

            if (selectedEvent?._id === eventId) {
                setSelectedEvent(res.data);
            }

        } catch (error) {
            console.error("Import failed", error);
            alert("Failed to import event.");
        } finally {
            setIsImporting(false);
        }
    };

    const handleLogout = async () => {
        await signOut(auth);
        navigate('/');
    };

    // --- COMPUTED VALUES ---

    const uniqueLocations = useMemo(() => {
        const locs = new Set(events.map(e => e.city || e.venue).filter(Boolean));
        return ["all", ...Array.from(locs)].sort();
    }, [events]);

    const filteredEvents = useMemo(() => {
        return events.filter(event => {
            const matchesSearch = !search || event.title.toLowerCase().includes(search.toLowerCase());

            const eventLoc = (event.city || event.venue || "").toLowerCase();
            const matchesLocation = filterLocation === 'all' || eventLoc.includes(filterLocation.toLowerCase());

            const matchesStatus = filterStatus === 'all' || event.status === filterStatus;

            let matchesDate = true;
            const eventDate = new Date(event.date);
            if (dateStart) matchesDate = matchesDate && eventDate >= new Date(dateStart);
            if (dateEnd) {
                const endDateObj = new Date(dateEnd);
                endDateObj.setHours(23, 59, 59, 999);
                matchesDate = matchesDate && eventDate <= endDateObj;
            }

            return matchesSearch && matchesLocation && matchesDate && matchesStatus;
        });
    }, [events, search, filterLocation, dateStart, dateEnd, filterStatus]);

    const stats = useMemo(() => ({
        total: events.length,
        shown: filteredEvents.length,
        new: events.filter(e => e.status === 'new').length,
        imported: events.filter(e => e.status === 'imported').length,
    }), [events, filteredEvents]);

    return (
        <div className="flex h-screen flex-col bg-background text-foreground font-sans">

            {/* --- Dashboard Header --- */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-background flex-shrink-0">
                <div>
                    <h1 className="text-xl font-bold">Event Dashboard</h1>
                    <p className="text-sm text-muted-foreground">Admin Database Manager</p>
                </div>
                <div className="flex gap-2">
                    {/* --- HOME BUTTON --- */}
                    <Button variant="ghost" onClick={() => navigate('/')} className="gap-2">
                        <Home className="h-4 w-4" /> Home
                    </Button>

                    <Button onClick={handleScrape} disabled={isScraping} variant="outline" className="gap-2">
                        {isScraping ? <Loader2 className="animate-spin h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
                        {isScraping ? "Scraping..." : "Run Scraper Pipeline"}
                    </Button>

                    <Button variant="ghost" onClick={handleLogout} className="gap-2 text-red-500 hover:text-red-600 hover:bg-red-50">
                        <LogOut className="h-4 w-4" /> Logout
                    </Button>
                </div>
            </div>

            {/* --- Stats Bar --- */}
            <div className="flex flex-wrap gap-4 border-b border-border px-6 py-3 bg-secondary/20 flex-shrink-0">
                <StatPill label="Total" value={stats.total} />
                <StatPill label="Shown" value={stats.shown} color="text-[hsl(var(--accent))]" />
                <StatPill label="New" value={stats.new} color="text-blue-500" />
                <StatPill label="Imported" value={stats.imported} color="text-green-600" />
            </div>

            {/* --- Filter Bar --- */}
            <div className="flex flex-col xl:flex-row items-start xl:items-center gap-4 border-b border-border px-6 py-4 bg-background flex-shrink-0">
                {/* Search */}
                <div className="relative w-full xl:w-64">
                    <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        placeholder="Search titles..."
                        className="pl-8 h-9 bg-secondary/50 border-border"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
                    <Filter className="h-4 w-4 text-muted-foreground hidden xl:block" />

                    {/* Status Filter */}
                    <select
                        className="h-9 rounded-md border border-border bg-secondary/50 px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                    >
                        <option value="all">All Statuses</option>
                        <option value="new">New</option>
                        <option value="updated">Updated</option>
                        <option value="imported">Imported</option>
                        <option value="inactive">Inactive</option>
                    </select>

                    {/* Location Filter */}
                    <select
                        className="h-9 rounded-md border border-border bg-secondary/50 px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                        value={filterLocation}
                        onChange={(e) => setFilterLocation(e.target.value)}
                    >
                        {uniqueLocations.map(loc => (
                            <option key={loc} value={loc}>{loc === 'all' ? 'All Locations' : loc}</option>
                        ))}
                    </select>

                    {/* Date Filters */}
                    <div className="flex items-center gap-2 bg-secondary/50 border border-border rounded-md px-2">
                        <Input
                            type="date"
                            className="h-9 w-auto border-0 bg-transparent focus-visible:ring-0 p-0"
                            value={dateStart}
                            onChange={(e) => setDateStart(e.target.value)}
                        />
                        <span className="text-muted-foreground">-</span>
                        <Input
                            type="date"
                            className="h-9 w-auto border-0 bg-transparent focus-visible:ring-0 p-0"
                            value={dateEnd}
                            onChange={(e) => setDateEnd(e.target.value)}
                        />
                    </div>

                    {/* Clear Filters */}
                    {(search || dateStart || dateEnd || filterLocation !== 'all' || filterStatus !== 'all') && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                setSearch(''); setDateStart(''); setDateEnd('');
                                setFilterLocation('all'); setFilterStatus('all');
                            }}
                            className="h-9 px-2 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-4 w-4 mr-1" /> Clear
                        </Button>
                    )}
                </div>
            </div>

            {/* --- Main Content (Split View) --- */}
            <div className="flex flex-1 overflow-hidden relative">

                {/* Left: Table */}
                <div className={`flex-1 overflow-auto p-0 transition-all duration-300 ${selectedEvent ? "w-full lg:w-1/2 lg:border-r border-border hidden lg:block" : "w-full"}`}>
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 sticky top-0 z-10">
                        <tr>
                            <th className="px-6 py-3">Event</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3 hidden xl:table-cell">Venue</th>
                            <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                        {filteredEvents.length === 0 ? (
                            <tr><td colSpan="5" className="text-center py-12 text-muted-foreground">No events match your filters</td></tr>
                        ) : (
                            filteredEvents.map(event => (
                                <tr
                                    key={event._id}
                                    onClick={() => setSelectedEvent(event)}
                                    className={`group hover:bg-secondary/40 cursor-pointer transition-colors ${selectedEvent?._id === event._id ? "bg-secondary/60" : ""}`}
                                >
                                    <td className="px-6 py-4 font-medium">
                                        <div className="flex items-center gap-3">
                                            <div className="relative h-9 w-9 flex-shrink-0">
                                                <img src={event.imageUrl} className="h-full w-full rounded object-cover bg-secondary" alt="" />
                                                {event.status === 'new' && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-background"></span>}
                                            </div>
                                            <span className="line-clamp-1 break-all font-semibold">{event.title}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <StatusBadge status={event.status} />
                                    </td>
                                    <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">
                                        {new Date(event.date).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 text-muted-foreground hidden xl:table-cell truncate max-w-[120px]">
                                        {event.venue || event.city}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        {event.status !== 'imported' ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 opacity-0 group-hover:opacity-100 transition-opacity"
                                                onClick={(e) => handleImport(event._id, e)}
                                            >
                                                <Import className="h-3.5 w-3.5 mr-2" /> Import
                                            </Button>
                                        ) : (
                                            <div className="flex justify-end text-green-600">
                                                <CheckCircle className="h-5 w-5" />
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                        </tbody>
                    </table>
                </div>

                {/* Right: Event Detail Sidebar */}
                {selectedEvent && (
                    <div className="absolute inset-0 lg:static lg:inset-auto w-full lg:w-[450px] flex-shrink-0 bg-background lg:bg-card border-l border-border flex flex-col z-20 shadow-xl lg:shadow-none animate-in slide-in-from-right-10 duration-200">

                        {/* Sidebar Header */}
                        <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-background/95 backdrop-blur z-10 sticky top-0">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Event Details</span>
                                <StatusBadge status={selectedEvent.status} />
                            </div>
                            <Button variant="ghost" size="icon" onClick={() => setSelectedEvent(null)}><X className="h-5 w-5" /></Button>
                        </div>

                        {/* Sidebar Content */}
                        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">

                            {/* Image Header */}
                            <div className="aspect-video rounded-lg overflow-hidden border border-border bg-secondary relative shadow-sm">
                                <img src={selectedEvent.imageUrl} className="w-full h-full object-cover" alt="" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-4">
                                    <h2 className="text-white text-xl font-bold leading-tight line-clamp-2 drop-shadow-md">
                                        {selectedEvent.title}
                                    </h2>
                                </div>
                            </div>

                            {/* Import Status Box */}
                            {selectedEvent.status === 'imported' ? (
                                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4 space-y-2">
                                    <div className="flex items-center gap-2 text-green-700 font-semibold text-sm">
                                        <CheckCircle className="h-4 w-4" /> Imported to Platform
                                    </div>
                                    <div className="text-xs text-green-800 space-y-1 ml-6">
                                        <p><span className="font-medium">By:</span> {selectedEvent.importedBy}</p>
                                        <p><span className="font-medium">On:</span> {new Date(selectedEvent.importedAt).toLocaleString()}</p>
                                        {selectedEvent.importNotes && (
                                            <p className="italic border-l-2 border-green-500/30 pl-2 mt-1">"{selectedEvent.importNotes}"</p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-4">
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5" />
                                        <div className="space-y-3 flex-1">
                                            <p className="text-sm text-blue-700 font-medium">This event is not yet live on the user platform.</p>
                                            <Button
                                                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                                                onClick={() => handleImport(selectedEvent._id)}
                                                disabled={isImporting}
                                            >
                                                {isImporting ? <Loader2 className="animate-spin h-4 w-4 mr-2"/> : <Import className="h-4 w-4 mr-2" />}
                                                Import Event Now
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Metadata Grid */}
                            <div className="grid grid-cols-1 gap-4 text-sm">
                                <div className="flex items-center gap-3 p-3 rounded-md bg-secondary/30">
                                    <Calendar className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">Date & Time</p>
                                        <p className="font-medium">
                                            {new Date(selectedEvent.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 rounded-md bg-secondary/30">
                                    <MapPin className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">Location</p>
                                        <p className="font-medium">{selectedEvent.venue ? `${selectedEvent.venue}, ${selectedEvent.city}` : selectedEvent.city}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3 rounded-md bg-secondary/30">
                                    <Clock className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">Last Scraped</p>
                                        <p className="font-medium">{selectedEvent.lastScrapedAt ? new Date(selectedEvent.lastScrapedAt).toLocaleDateString() : 'Unknown'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Description */}
                            <div>
                                <h3 className="font-semibold mb-2 text-foreground">Description</h3>
                                <div className="p-4 rounded-lg bg-secondary/20 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap max-h-[200px] overflow-y-auto">
                                    {selectedEvent.description || "No description available."}
                                </div>
                            </div>

                            {/* Source Link */}
                            <div className="pt-4 border-t border-border mt-auto">
                                <Button variant="outline" className="w-full justify-between" asChild>
                                    <a href={selectedEvent.originalUrl} target="_blank" rel="noopener noreferrer">
                                        <span>View Original Source</span>
                                        <ExternalLink className="h-4 w-4" />
                                    </a>
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminDashboard;