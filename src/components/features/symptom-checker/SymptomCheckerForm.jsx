'use client';
import React, { useEffect, useState, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import * as ReactDOM from 'react-dom';
import { getHealthAssessment } from '@/app/actions';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  Loader2, AlertCircle, ClipboardCheck, Stethoscope, FileText, User,
  PlusCircle, X, Award, MapPin, Phone, Calendar, ChevronDown, ChevronUp,
  Activity, TrendingUp, Star,
} from 'lucide-react';
import { PrecautionaryAdvice } from '@/components/features/care-plan/PrecautionaryAdvice';
import { TestSuggestions } from '@/components/features/care-plan/TestSuggestions';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  doctors, commonSymptoms, commonConditions, conditionToSpecialty,
  precautions, fallbackPrescribedPlans, defaultPrescribedPlan,
} from '@/data';
import { DoctorDetailsDialog } from '@/components/features/appointments/DoctorDetailsDialog';

const useActionStateHook = React.useActionState || ReactDOM.useFormState;
import { DoctorAssistant } from '@/components/features/doctor-assistant/DoctorAssistant';
import { PrescribedPlanCard } from '@/components/features/care-plan/PrescribedPlanCard';

const INDIAN_DOCTOR_NAMES = [
  'Dr. Aarav Mehta', 'Dr. Priya Sharma', 'Dr. Amit Patel',
  'Dr. Sneha Reddy', 'Dr. Sanjay Sen', 'Dr. Neha Gupta',
  'Dr. Vikram Malhotra', 'Dr. Kavita Joshi', 'Dr. Anil Verma', 'Dr. Divya Iyer',
];

/* ── Animated Likelihood Bar ── */
function LikelihoodBar({ value, color = 'emerald' }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(value), 80);
    return () => clearTimeout(t);
  }, [value]);
  const colorMap = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
  };
  return (
    <div className="likelihood-bar-track w-full mt-1.5">
      <div
        className={`likelihood-bar-fill ${colorMap[color]}`}
        style={{ width: `${width}%`, transition: 'width 0.6s cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </div>
  );
}

/* ── Submit Button ── */
function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="cta-btn-primary disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
    >
      {pending ? (
        <><Loader2 className="animate-spin w-4 h-4" />Analysing…</>
      ) : (
        <><ClipboardCheck className="w-4 h-4" strokeWidth={1.5} />Assess Symptoms</>
      )}
    </button>
  );
}

const initialState = { potentialConditions: [], error: null };

export function SymptomCheckerForm() {
  const [state, formAction] = useActionStateHook(getHealthAssessment, initialState);
  const [symptoms, setSymptoms] = useState('');
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState(null);
  const [doctorState, setDoctorState] = useState('idle');
  const [lastActionDetail, setLastActionDetail] = useState('');
  const [assessmentResult, setAssessmentResult] = useState(initialState);
  const [apiKey, setApiKey] = useState('');
  const [doctorName, setDoctorName] = useState('Dr. Amit Patel');
  const [expandedOtherConditions, setExpandedOtherConditions] = useState({});
  const { toast } = useToast();
  const resultsRef = useRef(null);

  useEffect(() => {
    setDoctorName(INDIAN_DOCTOR_NAMES[Math.floor(Math.random() * INDIAN_DOCTOR_NAMES.length)]);
    if (typeof window !== 'undefined') {
      const savedKey = localStorage.getItem('vha_gemini_key');
      if (savedKey) setApiKey(savedKey);
      const handleStorageUpdate = () => {
        const updatedKey = localStorage.getItem('vha_gemini_key');
        setApiKey(updatedKey || '');
      };
      window.addEventListener('vha_storage_update', handleStorageUpdate);
      return () => window.removeEventListener('vha_storage_update', handleStorageUpdate);
    }
  }, []);

  useEffect(() => {
    if (state.potentialConditions?.length > 0) {
      setAssessmentResult({ potentialConditions: state.potentialConditions, error: null });
      setDoctorState('success');
      const scrollTimer = setTimeout(
        () => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        200
      );
      return () => clearTimeout(scrollTimer);
    } else if (state.error) {
      toast({ variant: 'destructive', title: 'Submission Error', description: state.error });
      setAssessmentResult({ potentialConditions: [], error: state.error });
      setDoctorState('idle');
    }
  }, [state, toast]);

  const handleConsultClick = () => document.getElementById('doctor-directory')?.scrollIntoView({ behavior: 'smooth' });

  const addSymptom = (symptom) => {
    setSymptoms(prev => {
      const list = prev ? prev.split(', ').filter(s => s) : [];
      if (!list.map(s => s.toLowerCase()).includes(symptom.toLowerCase())) list.push(symptom);
      return list.join(', ');
    });
    setDoctorState('adding');
    setLastActionDetail(symptom);
  };

  const addConditionSymptoms = (condition) => {
    const cs = commonConditions[condition];
    if (cs) {
      setSymptoms(cs.join(', '));
      setDoctorState('adding');
      setLastActionDetail(condition);
    }
  };

  const handleClear = () => {
    setSymptoms('');
    setAssessmentResult(initialState);
    setDoctorState('cleared');
    setExpandedOtherConditions({});
  };

  const mostProbableCondition = assessmentResult.potentialConditions?.[0];
  const otherConditions = assessmentResult.potentialConditions?.slice(1);
  const getRecommendedDoctor = (conditionObj) => {
    if (!conditionObj?.condition) return null;
    const condKey = conditionObj.condition.toLowerCase().trim();
    let specialty = Object.hasOwn(conditionToSpecialty, condKey)
      ? conditionToSpecialty[condKey]
      : undefined;
    if (!specialty) {
      const match = Object.entries(conditionToSpecialty).find(([c]) =>
        condKey.includes(c) || c.includes(condKey)
      );
      if (match) specialty = match[1];
    }
    if (specialty) {
      const matchedDoctor = doctors.find(d => d.specialty?.toLowerCase() === specialty.toLowerCase());
      if (matchedDoctor) return matchedDoctor;
    }
    return doctors.find(d => d.specialty === 'General Practitioner') || doctors[0];
  };

  const recommendedDoctor = mostProbableCondition ? getRecommendedDoctor(mostProbableCondition) : null;

  return (
    <div className="w-full mx-auto space-y-8">

      {/* ─── Symptom Checker Card ─── */}
      <div className="glass-panel rounded-2xl border border-white/[0.08] overflow-hidden animate-fade-in-up">
        <div className="p-6 md:p-8">
          {/* Header */}
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl shrink-0">
              <FileText className="w-6 h-6 text-emerald-400" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="font-headline font-semibold text-2xl text-[#eef0f5]">Symptom Checker</h2>
              <p className="text-[#a3a9b8] text-sm mt-1">
                Describe your symptoms or select from the quick-add options below
              </p>
            </div>
          </div>

          {/* Common Symptoms */}
          <div className="mb-5">
            <h4 className="font-medium mb-3 text-xs text-[#7a8296] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.5} />
              Common symptoms
            </h4>
            <div className="flex flex-wrap gap-2">
              {commonSymptoms.map((symptom, i) => (
                <button
                  key={symptom}
                  type="button"
                  style={{ animationDelay: `${Math.min(i, 5) * 25}ms` }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium bg-[#1a1e28] border border-white/[0.08] text-[#eef0f5] hover:bg-emerald-500/15 hover:text-emerald-300 hover:border-emerald-500/30 transition-colors duration-150 tag-pop animate-fade-in-up flex items-center gap-1.5"
                  onClick={() => addSymptom(symptom)}
                >
                  <PlusCircle className="w-3 h-3 text-[#a3a9b8]" />
                  {symptom}
                </button>
              ))}
            </div>
          </div>

          {/* Common Conditions */}
          <div className="mb-6">
            <h4 className="font-medium mb-3 text-xs text-[#7a8296] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.5} />
              Common conditions
            </h4>
            <div className="flex flex-wrap gap-2">
              {['common cold', 'influenza (flu)', 'migraine', 'allergic rhinitis', 'tension headache', 'gastroenteritis'].map((condition, i) => (
                <button
                  key={condition}
                  type="button"
                  style={{ animationDelay: `${Math.min(i, 5) * 25}ms` }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium bg-[#1a1e28] border border-white/[0.08] text-[#eef0f5] hover:bg-emerald-500/15 hover:text-emerald-300 hover:border-emerald-500/30 transition-colors duration-150 tag-pop animate-fade-in-up flex items-center gap-1.5 capitalize"
                  onClick={() => addConditionSymptoms(condition)}
                >
                  <PlusCircle className="w-3 h-3 text-[#a3a9b8]" />
                  {condition}
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form
            onSubmit={() => { setLastActionDetail(symptoms); setDoctorState('thinking'); }}
            action={formAction}
            className="space-y-4"
          >
            <input type="hidden" name="apiKey" value={apiKey} />
            <div className="relative">
              <Textarea
                name="symptoms"
                placeholder="I'm experiencing headache, mild fever, and a sore throat for 2 days…"
                className="min-h-[130px] text-sm pr-12 bg-[#161a24] text-[#eef0f5] border-white/10 focus-visible:ring-emerald-500 focus-visible:border-emerald-500/50 transition-colors duration-150 resize-none rounded-xl placeholder:text-[#7a8296]"
                required
                value={symptoms}
                onChange={e => {
                  setSymptoms(e.target.value);
                  if (doctorState !== 'typing' && e.target.value.trim().length > 0) setDoctorState('typing');
                  else if (e.target.value.trim().length === 0) setDoctorState('idle');
                }}
              />
              {symptoms && (
                <button
                  type="button"
                  className="absolute right-3 top-3 h-7 w-7 rounded-full hover:bg-white/10 transition-colors duration-150 flex items-center justify-center"
                  onClick={handleClear}
                  aria-label="Clear symptoms"
                >
                  <X className="h-3.5 w-3.5 text-[#a3a9b8]" />
                </button>
              )}
            </div>
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#7a8296]">
                {symptoms.length > 0 ? `${symptoms.split(',').filter(s => s.trim()).length} symptom(s) added` : 'No symptoms added yet'}
              </p>
              <SubmitButton />
            </div>
          </form>
        </div>
      </div>

      {/* ─── Assessment Results ─── */}
      {assessmentResult.potentialConditions?.length > 0 && (
        <div
          ref={resultsRef}
          className="glass-panel rounded-2xl border border-white/[0.08] overflow-hidden animate-card-reveal"
        >
          <div className="p-6 md:p-8 space-y-8">
            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl">
                <Stethoscope className="w-6 h-6 text-emerald-400" strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="font-headline font-semibold text-2xl text-[#eef0f5]">Assessment Results</h2>
                <p className="text-[#a3a9b8] text-sm mt-0.5">Based on your reported symptoms — not a medical diagnosis</p>
              </div>
            </div>

            {/* ── Most Probable Condition ── */}
            {mostProbableCondition && (
              <>
                <div className="relative rounded-2xl border border-emerald-500/30 bg-[#151a24] p-5 md:p-7 overflow-hidden animate-scale-in">
                  {/* Top row */}
                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <div className="flex items-center gap-2">
                      <ClipboardCheck className="w-5 h-5 text-emerald-400" strokeWidth={1.5} />
                      <h3 className="text-lg font-semibold text-emerald-400 font-headline">Top Recommendation</h3>
                    </div>
                    <div className="inline-flex items-center gap-1.5 bg-emerald-500 text-emerald-950 px-3 py-1 rounded-lg font-semibold text-sm tabular-nums">
                      <Award className="w-4 h-4" />
                      {mostProbableCondition.likelihood}% Match
                    </div>
                  </div>

                  {/* Condition name — highlighted and prominent */}
                  <div className="relative z-10 mb-5 p-4 sm:p-5 rounded-xl bg-[#11141c] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-medium text-emerald-400 block mb-1">
                        Identified condition
                      </span>
                      <h4 className="text-2xl sm:text-3xl font-semibold tracking-tight capitalize text-[#eef0f5]">
                        {mostProbableCondition.condition}
                      </h4>
                    </div>
                    <div className="inline-flex items-center gap-1.5 self-start sm:self-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Primary Assessment
                    </div>
                  </div>

                  <div className="relative z-10">
                    <PrecautionaryAdvice condition={mostProbableCondition} />
                  </div>
                  <div className="relative z-10 mt-4">
                    <TestSuggestions conditions={[mostProbableCondition.condition]} />
                  </div>
                </div>

                <PrescribedPlanCard
                  plan={mostProbableCondition.prescribedPlan}
                  doctorName={doctorName}
                  conditionName={mostProbableCondition.condition}
                />
              </>
            )}

            {/* ── Other Possible Conditions ── */}
            {otherConditions?.length > 0 && (
              <div className="space-y-4">
                <div className="glow-divider" />
                <h3 className="text-lg font-semibold tracking-tight font-headline text-[#eef0f5] pt-2 flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-[#a3a9b8]" strokeWidth={1.5} />
                  Other Possibilities
                </h3>

                <div className="space-y-3">
                  {otherConditions.map((item, index) => {
                    const isExpanded = !!expandedOtherConditions[index];
                    const barColor = item.likelihood >= 50 ? 'amber' : 'rose';
                    return (
                      <div
                        key={index}
                        style={{ animationDelay: `${Math.min(index, 5) * 50}ms` }}
                        className="rounded-xl border border-white/[0.08] bg-[#161a24] p-5 transition-colors duration-150 hover:border-white/[0.15] animate-slide-in-right"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="text-base sm:text-lg font-semibold px-3 py-1 capitalize rounded-lg bg-[#1a1e28] border border-white/10 text-[#eef0f5]">
                                {item.condition}
                              </span>
                              <span className="text-xs font-medium text-[#a3a9b8] bg-white/[0.05] px-2.5 py-1 rounded-md border border-white/[0.08] shrink-0 tabular-nums">
                                {item.likelihood}% Match
                              </span>
                              {item.likelihood < 50 ? (
                                <span className="text-xs bg-rose-500/10 text-rose-300 border border-rose-500/20 font-medium px-2.5 py-0.5 rounded-md shrink-0">Low Likelihood</span>
                              ) : (
                                <span className="text-xs bg-amber-500/10 text-amber-300 border border-amber-500/20 font-medium px-2.5 py-0.5 rounded-md shrink-0">Moderate Likelihood</span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedOtherConditions(prev => ({ ...prev, [index]: !prev[index] }))}
                            className="flex items-center gap-1.5 font-medium text-xs bg-[#1a1e28] border border-white/10 hover:bg-[#232836] text-[#eef0f5] rounded-lg px-3 py-2 transition-colors duration-150 shrink-0 btn-press"
                          >
                            <span>{isExpanded ? 'Hide' : 'View Plan'}</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        <div className="mt-3">
                          <LikelihoodBar value={item.likelihood} color={barColor} />
                        </div>

                        {isExpanded && (
                          <div className="mt-4 pt-4 border-t border-white/[0.08] space-y-4 animate-fade-in-up">
                            <PrecautionaryAdvice condition={item} />
                            <TestSuggestions conditions={[item.condition]} />
                            {item.prescribedPlan && (
                              <PrescribedPlanCard
                                plan={item.prescribedPlan}
                                doctorName={doctorName}
                                conditionName={item.condition}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Recommended Doctor ── */}
            <div className="glass-card rounded-2xl border border-white/[0.08] bg-[#161a24] relative overflow-hidden animate-slide-in-left">
              <div className="p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-white/[0.05] border border-white/10 p-2.5 rounded-xl">
                    <User className="w-5 h-5 text-emerald-400" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-headline font-semibold text-lg text-[#eef0f5]">Next Steps: See a Professional</h3>
                </div>
                <p className="text-[#a3a9b8] text-sm mb-5">
                  {recommendedDoctor
                    ? 'Based on your assessment, we recommend this specialist:'
                    : 'This AI assessment is a helpful first step. Please consult a qualified healthcare provider.'}
                </p>

                {recommendedDoctor && (() => {
                  const RecommendedDoctorIcon = recommendedDoctor.icon || Stethoscope;
                  return (
                    <div
                      className="doctor-card mb-4 cursor-pointer"
                      onClick={() => { setSelectedDoctorForBooking(recommendedDoctor); setDoctorState('booking'); }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="avatar-ring">
                          <div className="avatar-inner">
                            <RecommendedDoctorIcon className="w-5 h-5 text-emerald-400" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-headline font-semibold text-base text-[#eef0f5]">{recommendedDoctor.name}</div>
                          <div className="flex items-center gap-1 mt-1">
                            {[...Array(5)].map((_, i) => (
                              <Star key={i} className={`w-3 h-3 ${i < 4 ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`} />
                            ))}
                            <span className="text-xs text-[#7a8296] ml-1 tabular-nums">4.0</span>
                          </div>
                        </div>
                        <span className="avail-dot shrink-0" />
                      </div>
                      <div className="mt-4 space-y-2">
                        <div className="flex items-center gap-2 text-sm text-[#a3a9b8]">
                          <Stethoscope className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{recommendedDoctor.specialty}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-[#a3a9b8]">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{recommendedDoctor.area}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-[#a3a9b8]">
                          <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="tabular-nums">{recommendedDoctor.contact}</span>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-end gap-2 text-sm font-medium text-emerald-400">
                        <Calendar className="w-4 h-4" />
                        Book an Appointment →
                      </div>
                    </div>
                  );
                })()}

                <button
                  onClick={handleConsultClick}
                  className="cta-btn-secondary text-sm py-2.5 px-5 w-full sm:w-auto justify-center"
                >
                  {recommendedDoctor ? 'Find Other Doctors' : 'Find a Doctor'}
                </button>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3 animate-fade-in-up">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-rose-400 mb-0.5">Important Disclaimer</div>
                <p className="text-xs text-[#a3a9b8] leading-relaxed">
                  This tool is for informational purposes only and does not constitute medical advice.
                  Please consult with a qualified healthcare professional for any health concerns.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Doctor Details Dialog */}
      {selectedDoctorForBooking && (
        <DoctorDetailsDialog
          doctor={selectedDoctorForBooking}
          onClose={() => { setSelectedDoctorForBooking(null); setDoctorState('idle'); }}
        />
      )}

      {/* Floating Doctor Assistant Widget */}
      <DoctorAssistant state={doctorState} details={lastActionDetail} doctorName={doctorName} />
    </div>
  );
}
