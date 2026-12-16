'use client';
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { bookAppointmentAction } from '@/app/actions';
import { Loader2, User, Phone } from 'lucide-react';

const availableTimes = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
];

export function DoctorDetailsDialog({ doctor, onClose }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  useEffect(() => {
    setSelectedDate(new Date());
    setSelectedTime('');
    setIsSubmitting(false);
  }, [doctor?.id]);

  if (!doctor) return null;

  const slotOptions = Array.isArray(doctor.availableSlots) && doctor.availableSlots.length > 0
    ? doctor.availableSlots
    : availableTimes;

  const handleBooking = async () => {
    const isDateValid = selectedDate instanceof Date && !isNaN(selectedDate.getTime());
    if (!isDateValid || !selectedTime) {
      toast({
        variant: 'destructive',
        title: 'Incomplete Information',
        description: 'Please select both a date and a time slot for your appointment.',
      });
      return;
    }

    const trimmedName = patientName.trim();
    if (trimmedName && trimmedName.length < 2) {
      toast({
        variant: 'destructive',
        title: 'Invalid Name',
        description: 'Patient name must be at least 2 characters.',
      });
      return;
    }

    const trimmedPhone = patientPhone.trim();
    if (trimmedPhone && (trimmedPhone.length < 8 || !/^[+\d\s()-]+$/.test(trimmedPhone))) {
      toast({
        variant: 'destructive',
        title: 'Invalid Phone Number',
        description: 'Please enter a valid contact phone number (at least 8 characters).',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await bookAppointmentAction({
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorSpecialty: doctor.specialty,
        patientName: trimmedName || 'Guest Patient',
        patientPhone: trimmedPhone || '+91 98765 43210',
        date: format(selectedDate, 'yyyy-MM-dd'),
        timeSlot: selectedTime
      });

      if (res?.success) {
        toast({
          title: `Appointment Confirmed! (${res.booking?.id || 'Confirmed'})`,
          description: `Your appointment with ${doctor.name} is scheduled for ${format(selectedDate, 'PPP')} at ${selectedTime}.`,
        });
        onClose();
      } else {
        toast({
          variant: 'destructive',
          title: 'Booking Notice',
          description: res?.error || 'The selected slot might already be occupied. Please choose another slot.',
        });
      }
    } catch {
      toast({
        variant: 'destructive',
        title: 'Booking Failed',
        description: 'An unexpected error occurred while booking. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(doctor)} onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
      <DialogContent className="sm:max-w-[440px] glass-dialog border border-white/10 animate-fade-in-up">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl text-[#eef0f5]">
            Book Appointment
          </DialogTitle>
          <DialogDescription className="font-medium text-[#a3a9b8]">
            {doctor.name} — {doctor.specialty}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3.5 py-3">
          {/* Calendar */}
          <div className="flex justify-center bg-[#161a24] p-2.5 rounded-xl border border-white/[0.08]">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md bg-transparent text-foreground scale-95"
              disabled={{ before: startOfToday }}
            />
          </div>

          {/* Time Slot Picker */}
          <div>
            <label className="text-xs font-medium text-[#a3a9b8] mb-1.5 block">Select Time Slot</label>
            <div className="grid grid-cols-3 gap-2 mb-2">
              {slotOptions.map(time => {
                const isSelected = selectedTime === time;
                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => setSelectedTime(time)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-lg border transition-colors duration-150 tabular-nums ${
                      isSelected
                        ? 'bg-emerald-500 text-emerald-950 border-emerald-400 font-semibold'
                        : 'bg-[#1a1e28] border-white/[0.08] text-[#eef0f5] hover:bg-[#232836]'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
            <Select onValueChange={setSelectedTime} value={selectedTime || undefined}>
              <SelectTrigger className="bg-[#1a1e28] border-white/10 focus:ring-emerald-500 text-xs">
                <SelectValue placeholder="Or choose time from dropdown..." />
              </SelectTrigger>
              <SelectContent className="bg-[#11141c] border-white/10 text-foreground">
                {slotOptions.map(time => (
                  <SelectItem key={time} value={time} className="focus:bg-emerald-500/20 focus:text-foreground">
                    {time}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Patient Details */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="text-xs font-medium text-[#a3a9b8] mb-1 block">Patient Name</label>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="bg-[#1a1e28] border-white/10 text-xs h-8 pl-7"
                />
                <User className="w-3.5 h-3.5 text-[#7a8296] absolute left-2 top-2.5 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[#a3a9b8] mb-1 block">Phone Number</label>
              <div className="relative">
                <Input
                  type="tel"
                  placeholder="+91 98765 XXXXX"
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="bg-[#1a1e28] border-white/10 text-xs h-8 pl-7"
                />
                <Phone className="w-3.5 h-3.5 text-[#7a8296] absolute left-2 top-2.5 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onClose()}
            disabled={isSubmitting}
            className="border-white/10 bg-[#1a1e28] hover:bg-[#232836] text-[#eef0f5]"
          >
            Cancel
          </Button>
          <Button
            onClick={handleBooking}
            disabled={isSubmitting}
            className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-semibold"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                Scheduling...
              </>
            ) : (
              'Confirm Appointment'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default DoctorDetailsDialog;
