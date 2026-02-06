import React, { useState } from 'react';
import axios from 'axios';
import { X, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from "./ui/button";
import { Input } from "./ui/input";

const TicketModal = ({ event, isOpen, onClose }) => {
    const [email, setEmail] = useState("");
    const [consent, setConsent] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!isOpen || !event) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // 1. Save to Database
            await axios.post('http://localhost:5000/api/email-capture', {
                email,
                consent,
                eventId: event._id,
                eventTitle: event.title
            });

            // 2. Redirect to Original URL
            window.open(event.originalUrl, '_blank');

            // 3. Close Modal
            onClose();
            setEmail(""); // Reset form
            setConsent(false);

        } catch (error) {
            console.error("Failed to capture email:", error);
            alert("Something went wrong. Redirecting you anyway...");
            window.open(event.originalUrl, '_blank');
            onClose();
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* Modal Content */}
            <div className="relative w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-zinc-800">
                    <div>
                        <h2 className="text-xl font-bold text-white">Get Tickets</h2>
                        <p className="text-sm text-zinc-400 mt-1">
                            Enter your email to continue to <span className="text-white font-medium">{event.title}</span>
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-zinc-500 hover:text-white transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 pt-4 flex flex-col gap-6">

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-zinc-200">Email address</label>
                        <Input
                            type="email"
                            required
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="bg-zinc-900 border-zinc-700 text-white placeholder:text-zinc-500 focus-visible:ring-orange-500"
                        />
                    </div>

                    <div className="flex items-start gap-3">
                        <input
                            type="checkbox"
                            id="consent"
                            checked={consent}
                            onChange={(e) => setConsent(e.target.checked)}
                            className="mt-1 h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-orange-500 focus:ring-orange-500"
                        />
                        <label htmlFor="consent" className="text-sm text-zinc-400 leading-relaxed cursor-pointer">
                            I agree to receive event updates and promotional emails from Sydney Events.
                            You can unsubscribe at any time.
                        </label>
                    </div>

                    <Button
                        type="submit"
                        disabled={!email || isSubmitting}
                        className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-6 text-base"
                    >
                        {isSubmitting ? (
                            <Loader2 className="animate-spin mr-2" />
                        ) : (
                            <>Continue to Tickets <ArrowRight className="ml-2 h-4 w-4" /></>
                        )}
                    </Button>

                </form>
            </div>
        </div>
    );
};

export default TicketModal;