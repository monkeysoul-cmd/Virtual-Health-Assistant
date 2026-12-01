import React from 'react';
import { HeartPulse } from 'lucide-react';

/**
 * Main Hero Header section
 */
export function HeroSection() {
  return (
    <section className="relative w-full pt-16 pb-10 px-4 z-10 text-center">
      {/* Hero icon */}
      <div className="relative flex items-center justify-center mb-6 animate-fade-in-up">
        <div className="bg-emerald-500/10 p-4 rounded-2xl border border-emerald-500/20">
          <HeartPulse className="w-9 h-9 text-emerald-400" strokeWidth={1.5} />
        </div>
      </div>

      {/* Headline */}
      <div className="animate-fade-in-up" style={{ animationDelay: '60ms' }}>
        <h1 className="font-headline font-semibold tracking-tight text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.06] max-w-4xl mx-auto text-[#eef0f5]">
          Virtual Health Assistant
        </h1>
      </div>

      {/* Subtitle */}
      <p className="mt-4 text-[#a3a9b8] text-base md:text-lg max-w-xl mx-auto leading-relaxed font-normal animate-fade-in-up" style={{ animationDelay: '120ms' }}>
        AI-powered symptom analysis, personalised recovery plans,
        and an intelligent doctor directory — all in one place.
      </p>
    </section>
  );
}

export default HeroSection;
