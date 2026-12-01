import React from 'react';
import {
  HeartPulse, Activity, Stethoscope, Pill, Heart, Thermometer,
  Syringe, Microscope, Droplets, FlaskConical, Scan, BrainCircuit,
} from 'lucide-react';

/**
 * Static clinical equipment icons in side gutters (desktop only)
 */
export function FloatingSideGutter() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none opacity-50 hidden xl:block">
      {/* Right column — medical equipment cards */}
      <div className="absolute top-[8%] right-[1.5%] lg:right-[2%] xl:right-[3%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Stethoscope className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[23%] right-[1.5%] lg:right-[2.5%] xl:right-[3.5%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <HeartPulse className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[39%] right-[1.5%] lg:right-[2%] xl:right-[3%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Thermometer className="w-5 h-5 sm:w-6 sm:h-6 xl:w-7 xl:h-7 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[55%] right-[1.5%] lg:right-[2.5%] xl:right-[3.5%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Microscope className="w-7 h-7 sm:w-8 sm:h-8 xl:w-9 xl:h-9 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[71%] right-[1.5%] lg:right-[2%] xl:right-[3%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <FlaskConical className="w-5 h-5 sm:w-6 sm:h-6 xl:w-7 xl:h-7 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[86%] right-[1.5%] lg:right-[2.5%] xl:right-[3.5%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Scan className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 text-slate-600" strokeWidth={1.5} />
      </div>

      {/* Left column — medical equipment cards */}
      <div className="absolute top-[6%] left-[1.5%] lg:left-[2%] xl:left-[3%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Pill className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[20%] left-[1.5%] lg:left-[2.5%] xl:left-[3.5%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Activity className="w-7 h-7 sm:w-8 sm:h-8 xl:w-9 xl:h-9 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[36%] left-[1.5%] lg:left-[2%] xl:left-[3%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Syringe className="w-5 h-5 sm:w-6 sm:h-6 xl:w-7 xl:h-7 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[52%] left-[1.5%] lg:left-[2.5%] xl:left-[3.5%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Heart className="w-6 h-6 sm:w-7 sm:h-7 xl:w-8 xl:h-8 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[68%] left-[1.5%] lg:left-[2%] xl:left-[3%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <Droplets className="w-5 h-5 sm:w-6 sm:h-6 xl:w-7 xl:h-7 text-slate-600" strokeWidth={1.5} />
      </div>
      <div className="absolute top-[83%] left-[1.5%] lg:left-[2.5%] xl:left-[3.5%] p-2 sm:p-2.5 rounded-2xl bg-[#11141c] border border-white/[0.06]">
        <BrainCircuit className="w-7 h-7 sm:w-8 sm:h-8 xl:w-9 xl:h-9 text-slate-600" strokeWidth={1.5} />
      </div>
    </div>
  );
}

export default FloatingSideGutter;
