import React from 'react';
import { HeartPulse } from 'lucide-react';

/**
 * Main Hero Header section
 */
export function HeroSection() {
  return (
          <header className="relative w-full max-w-5xl mx-auto pt-12 pb-8 px-4 z-10">
            <div className="flex items-center gap-3 mb-4 animate-fade-in-up">
              <div className="bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                <HeartPulse className="w-5 h-5 text-emerald-400" strokeWidth={1.5} />
              </div>
              <span className="text-sm font-medium text-[#a3a9b8]">
                Symptom Triage & Specialist Directory
              </span>
            </div>

            <h1 className="font-headline font-semibold tracking-tight text-3xl sm:text-4xl md:text-5xl leading-[1.08] text-[#eef0f5] animate-fade-in-up" style={{ animationDelay: '60ms' }}>
              Virtual Health Assistant
            </h1>

              <p className="mt-3 text-[#a3a9b8] text-base md:text-lg max-w-2xl leading-relaxed font-normal animate-fade-in-up" style={{ animationDelay: '120ms' }}>
                Check everyday symptoms, review suggested care guidance, and book an appointment with a nearby specialist
              </p>
          </header>
          );
}

          export default HeroSection;
