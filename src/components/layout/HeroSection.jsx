import React from 'react';
import { ArrowDownRight, HeartPulse } from 'lucide-react';

/**
 * Simpler, typography-led hero section that frames the symptom checker cleanly below it.
 */
export function HeroSection() {
  return (
    <header className="relative w-full max-w-5xl mx-auto pt-6 pb-8 sm:pb-10 px-4 z-10">
      {/* Quiet navigation bar */}
      <nav
        aria-label="Primary"
        className="flex items-center justify-between gap-4 pb-4 mb-10 border-b border-white/[0.08]"
      >
        <a
          href="#checker"
          className="inline-flex items-center gap-2.5 text-[#eef0f5] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" strokeWidth={1.5} />
          <span className="font-headline font-medium text-sm text-[#eef0f5]">
            Virtual Health Assistant
          </span>
        </a>

        <div className="flex items-center gap-6">
          <a
            href="#checker"
            className="text-sm font-normal text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
          >
            Symptom checker
          </a>
          <a
            href="#doctor-directory"
            className="text-sm font-normal text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
          >
            Doctors
          </a>
        </div>
      </nav>

      {/* Clean, left-aligned hero block */}
      <div className="max-w-3xl space-y-4 animate-fade-in-up">
        <div className="inline-flex items-center gap-2 text-xs font-normal text-[#7a8296]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span>Clinical triage and specialist booking</span>
        </div>

        <h1 className="font-headline font-medium tracking-[-0.025em] text-4xl sm:text-5xl leading-[1.08] text-[#eef0f5]">
          Describe your symptoms, find the right care
        </h1>

        <p className="text-base sm:text-lg text-[#a3a9b8] leading-relaxed max-w-xl font-normal">
          Review likely conditions, recovery precautions, and book an open consultation slot with a nearby doctor.
        </p>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <a
            href="#checker"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#eef0f5] hover:bg-white text-[#0b0d14] text-sm font-medium transition-colors duration-150 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <span>Check symptoms</span>
            <ArrowDownRight className="w-4 h-4" strokeWidth={1.5} />
          </a>

          <a
            href="#doctor-directory"
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-normal text-[#a3a9b8] hover:text-[#eef0f5] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
          >
            <span>Browse specialists</span>
          </a>
        </div>
      </div>
    </header>
  );
}

export default HeroSection;
