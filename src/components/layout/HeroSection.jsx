import React from 'react';
import {
  ArrowRight,
  Calendar,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';

/**
 * Hero section with quiet navigation, direct actions, and a live triage case preview.
 */
export function HeroSection() {
  return (
    <header className="relative w-full max-w-5xl mx-auto pt-6 pb-10 sm:pb-12 px-4 z-10">
      {/* Quiet top bar */}
      <nav
        aria-label="Primary"
        className="flex items-center justify-between gap-4 pb-6 mb-8 sm:mb-10 border-b border-white/[0.06]"
      >
        <a
          href="#checker"
          className="flex items-center gap-2.5 text-[#eef0f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
        >
          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 shrink-0">
            <HeartPulse className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
          </span>
          <span className="font-headline font-medium text-sm tracking-tight text-[#eef0f5]">
            Virtual Health Assistant
          </span>
        </a>

        <div className="flex items-center gap-5 sm:gap-6">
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

      {/* Asymmetric split hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
        {/* Left column: copy & actions */}
        <div className="lg:col-span-6 space-y-5 animate-fade-in-up">
          <p className="text-xs font-medium text-[#7a8296] flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span>Symptom triage and specialist scheduling</span>
          </p>

          <h1 className="font-headline font-semibold tracking-[-0.02em] text-3xl sm:text-4xl lg:text-[42px] leading-[1.12] text-[#eef0f5]">
            Check everyday symptoms and book a specialist
          </h1>

          <p className="text-[#a3a9b8] text-base leading-relaxed max-w-lg font-normal">
            Enter how you feel to review probable conditions, recovery precautions, and available consultation slots near you.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#checker"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-emerald-500 hover:bg-emerald-400 text-emerald-950 text-sm font-semibold transition-colors duration-150 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0d14]"
            >
              <span>Assess symptoms</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </a>

            <a
              href="#doctor-directory"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#11141c] hover:bg-[#161a24] border border-white/[0.1] text-[#eef0f5] text-sm font-medium transition-colors duration-150 btn-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <span>Find a doctor</span>
            </a>
          </div>
        </div>

        {/* Right column: realistic coded triage preview */}
        <div
          className="lg:col-span-6 animate-fade-in-up"
          style={{ animationDelay: '60ms' }}
        >
          <div
            aria-label="Sample symptom assessment and specialist slot preview"
            className="rounded-2xl bg-[#11141c] border border-white/[0.08] p-5 space-y-3"
          >
            {/* Preview header */}
            <div className="flex items-center justify-between gap-4 pb-2 border-b border-white/[0.06]">
              <span className="text-xs font-medium text-[#a3a9b8]">
                Assessment preview
              </span>
              <span className="font-mono text-xs text-[#7a8296] tabular-nums">
                VHA-8K2M9Q
              </span>
            </div>

            {/* Symptom input snippet */}
            <div className="rounded-xl bg-[#161a24] border border-white/[0.06] p-3.5">
              <div className="text-xs text-[#7a8296]">Reported symptoms</div>
              <p className="text-sm text-[#eef0f5] mt-1 leading-snug">
                Throbbing one-sided headache with nausea and light sensitivity
              </p>
            </div>

            {/* Condition likelihood & precaution */}
            <div className="rounded-xl bg-[#161a24] border border-white/[0.06] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium text-[#eef0f5]">
                  Migraine
                </span>
                <span className="text-xs font-medium text-emerald-400 tabular-nums">
                  84% match
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div className="h-full w-[84%] rounded-full bg-emerald-500" />
              </div>

              <div className="flex items-center gap-2.5 pt-0.5 text-xs text-[#a3a9b8]">
                <ShieldCheck className="w-4 h-4 text-[#7a8296] shrink-0" strokeWidth={1.5} />
                <span>Rest in a quiet, dark room and maintain hydration</span>
              </div>
            </div>

            {/* Matched specialist & slot */}
            <div className="rounded-xl bg-[#161a24] border border-white/[0.06] p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#11141c] border border-white/[0.08] shrink-0">
                  <Stethoscope className="w-4 h-4 text-[#a3a9b8]" strokeWidth={1.5} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#eef0f5] truncate">
                    Dr. Rohan Mehra
                  </div>
                  <div className="text-xs text-[#7a8296] truncate">
                    Neurologist · Vaishali
                  </div>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#11141c] border border-white/[0.08] text-xs font-medium text-[#eef0f5] tabular-nums shrink-0">
                <Calendar className="w-4 h-4 text-[#7a8296]" strokeWidth={1.5} />
                <span>10:00 AM</span>
              </span>
            </div>

            {/* Quiet footer note */}
            <div className="flex items-center justify-between gap-4 pt-1 text-xs text-[#7a8296]">
              <span>Includes clinical precautions and lab test suggestions</span>
              <span className="tabular-nums shrink-0">21 doctors</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default HeroSection;
