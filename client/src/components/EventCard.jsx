import React from 'react';
import { Calendar, MapPin, ExternalLink } from 'lucide-react';

const EventCard = ({ event }) => {
    const dateObj = new Date(event.date);
    const dateStr = dateObj.toLocaleDateString('en-AU', {
        weekday: 'short', day: 'numeric', month: 'short'
    });

    const handleImageError = (e) => {
        e.target.src = "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=800&q=80";
    };

    return (
        <div className="group bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col h-[420px]">

            {/* Image Header */}
            <div className="h-48 overflow-hidden relative">
                <img
                    src={event.imageUrl}
                    alt={event.title}
                    onError={handleImageError}
                    className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute top-3 right-3 bg-white/95 backdrop-blur px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider text-indigo-600 shadow-sm">
                    {event.source}
                </div>
                {/* Date Badge Overlay */}
                <div className="absolute bottom-3 left-3 bg-indigo-600 text-white px-3 py-1 rounded-md text-xs font-bold shadow-sm flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {dateStr}
                </div>
            </div>

            {/* Content Body */}
            <div className="p-5 flex-grow flex flex-col">
                <h3 className="text-lg font-bold text-gray-900 mb-2 leading-tight line-clamp-2 group-hover:text-indigo-600 transition-colors" title={event.title}>
                    {event.title}
                </h3>

                <p className="text-gray-500 text-sm line-clamp-3 mb-4 flex-grow leading-relaxed">
                    {event.description}
                </p>

                {/* Footer */}
                <div className="mt-auto pt-4 border-t border-gray-50 flex items-center justify-between">
                    <div className="flex items-center text-xs text-gray-400 font-medium">
                        <MapPin className="w-3 h-3 mr-1" />
                        {event.city}
                    </div>

                    <a
                        href={event.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-gray-50 text-gray-900 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-900 hover:text-white transition-all"
                    >
                        Tickets
                        <ExternalLink className="w-3 h-3" />
                    </a>
                </div>
            </div>
        </div>
    );
};

export default EventCard;