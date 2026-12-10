import { z } from 'zod';

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function getLocalTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const appointmentBookingSchema = z.object({
  doctorId: z.union([z.string(), z.number()])
    .transform(v => String(v).trim())
    .refine(v => /^[a-zA-Z0-9_-]{1,64}$/.test(v), { message: 'Invalid doctor identifier.' }),
  doctorName: z.string().trim().min(2, { message: 'Doctor name is required.' }).max(120),
  doctorSpecialty: z.string().trim().max(100).optional().default('General Physician'),
  patientName: z.string().trim().min(2, { message: 'Patient name must be at least 2 characters.' }).max(100),
  patientPhone: z.string().trim()
    .min(8, { message: 'Valid phone number is required.' })
    .max(25)
    .regex(/^[+\d\s()-]+$/, { message: 'Valid phone number is required.' }),
  patientEmail: z.string().trim().max(254).email().optional().or(z.literal('')),
  date: z.string().trim()
    .refine(isValidCalendarDate, { message: 'Appointment date must be a valid YYYY-MM-DD calendar date.' })
    .refine(d => d >= getLocalTodayString(), { message: 'Appointment date cannot be in the past.' }),
  timeSlot: z.string().trim()
    .min(1, { message: 'Time slot selection is required.' })
    .max(20)
    .regex(/^(0?[1-9]|1[0-2]):[0-5]\d\s(AM|PM)$/, { message: 'Invalid time slot format.' }),
  symptoms: z.string().trim().max(1000).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const appointmentResponseSchema = z.object({
  id: z.string(),
  doctorId: z.union([z.string(), z.number()]),
  doctorName: z.string(),
  doctorSpecialty: z.string(),
  patientName: z.string(),
  patientPhone: z.string(),
  date: z.string(),
  timeSlot: z.string(),
  status: z.enum(['confirmed', 'cancelled', 'completed', 'rescheduled']).default('confirmed'),
  createdAt: z.string(),
  updatedAt: z.string(),
});
