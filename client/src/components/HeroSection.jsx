import React from "react";
import { ArrowRight, Calendar, Star } from "lucide-react";
import { Button } from "./ui/button"; // Using your actual UI components
import { Badge } from "./ui/badge";   // Using your actual UI components
import { Link } from "react-router-dom";

const HeroSection = () => {
    return (
        <section className="relative overflow-hidden bg-background border-b border-border/40 pb-16 pt-24 md:pb-32 md:pt-32">
            {/* --- Modern Background Pattern Effect --- */}
            <div className="absolute inset-0 bg-grid-white/[0.02] -z-10" />
            <div className="absolute h-full w-full bg-background [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)] -z-10" />
            {/* ---------------------------------------- */}

            <div className="mx-auto max-w-7xl px-6 lg:px-8">
                <div className="grid grid-cols-1 gap-y-16 lg:grid-cols-2 lg:gap-x-16 lg:items-center">

                    {/* --- Left Column: Text Content (Adapted structure from upload) --- */}
                    <div className="relative z-10 max-w-2xl lg:max-w-none">
                        <Badge variant="outline" className="mb-6 gap-2 py-1.5 px-3 text-sm border-[hsl(var(--accent))] text-[hsl(var(--accent))] bg-[hsl(var(--accent))]/10">
                            <Calendar className="h-4 w-4" />
                            The Pulse of the City
                        </Badge>

                        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-6xl mb-6 leading-[1.1]">
                            Discover the heartbeat <br className="hidden lg:block"/>of{" "}
                            <span className="text-[hsl(var(--accent))]">Sydney's</span> nightlife.
                        </h1>

                        <p className="text-lg leading-8 text-muted-foreground mb-8 max-w-xl">
                            Your curated feed of the latest gigs, underground parties, tech meetups, and cultural events across Sydney. Don't miss out on what's happening this weekend.
                        </p>

                        <div className="flex flex-wrap items-center gap-4">
                            <a href="#events-grid">
                                <Button size="lg" className="bg-[hsl(var(--accent))] hover:bg-[hsl(var(--accent))]/90 text-white gap-2 h-12 px-6 text-base">
                                    Explore Events <ArrowRight className="h-5 w-5" />
                                </Button>
                            </a>
                            <Link to="/admin">
                                <Button size="lg" variant="outline" className="h-12 px-6 text-base bg-background">
                                    Add Your Event
                                </Button>
                            </Link>
                        </div>

                        {/* Social Proof Section (Adapted structure) */}
                        <div className="mt-10 pt-10 border-t border-border/50 flex flex-col sm:flex-row gap-6 sm:items-center">
                            {/* Placeholder Avatars using Unsplash */}
                            <div className="flex -space-x-3">
                                {[
                                    "1535713875002-d1d0cf377fde",
                                    "1580489944761-15a19d654956",
                                    "1633332755192-727a05c4013d",
                                    "1507003211169-0a1dd7228f2d"
                                ].map((id, i) => (
                                    <img
                                        key={i}
                                        className="inline-block h-10 w-10 rounded-full ring-2 ring-background object-cover"
                                        src={`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=64&h=64&q=80`}
                                        alt={`User ${i}`}
                                    />
                                ))}
                            </div>
                            <div className="flex flex-col gap-1">
                                <div className="flex gap-1 text-[hsl(var(--accent))]">
                                    {[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                                </div>
                                <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">2,500+</span> events curated weekly.</p>
                            </div>
                        </div>
                    </div>

                    {/* --- Right Column: Image (Modernized style) --- */}
                    <div className="relative z-10 lg:h-full">
                        {/* A nice glowing effect behind the image */}
                        <div className="absolute -top-12 -right-12 -z-10 h-[300px] w-[300px] rounded-full bg-[hsl(var(--accent))]/20 blur-[100px]" />

                        <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-border/50 bg-card/50 backdrop-blur-sm">
                            {/* A high quality Sydney night image */}
                            <img
                                src="https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1200&q=80"
                                alt="Sydney Opera House at Night"
                                className="w-full h-auto object-cover rounded-2xl transform hover:scale-105 transition-transform duration-700"
                            />
                            {/* Overlay gradient for text readability if needed */}
                            <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent"></div>
                            <div className="absolute bottom-6 left-6 right-6">
                                <Badge className="bg-white/90 text-black backdrop-blur-md mb-2">Featured</Badge>
                                <p className="text-white font-bold text-xl">Vivid Sydney Festival</p>
                                <p className="text-white/80 text-sm">Lighting up the harbor soon.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default HeroSection;