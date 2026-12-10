/**
 * Appointment Scheduling & Patient Booking Service
 * Handles slot validation, booking persistence, and cancellation.
 */

const crypto = require('crypto');
const db = require('../config/db');
const doctorService = require('./doctorService');

const TIME_SLOT_REGEX = /^(0?[1-9]|1[0-2]):[0-5]\d\s(AM|PM)$/;
const DOCTOR_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const DEFAULT_UI_SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:00 PM'];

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

function createValidationError(message, code, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
}

class AppointmentService {
  /**
   * Generates a unique, high-entropy appointment confirmation code (80 bits)
   */
  generateBookingReference() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 5; attempt++) {
      let code = '';
      for (let i = 0; i < 16; i++) {
        code += chars.charAt(crypto.randomInt(0, chars.length));
      }
      const ref = `VHA-${code}`;
      if (!this.getAppointmentById(ref)) {
        return ref;
      }
    }
    throw createValidationError('Unable to allocate unique booking reference.', 'REFERENCE_ALLOCATION_FAILED', 503);
  }

  /**
   * Books a new doctor appointment (enforces full validation even when invoked directly)
   * @param {object} bookingData
   * @returns {object}
   */
  bookAppointment({
    doctorId,
    doctorName,
    doctorSpecialty,
    patientName,
    patientPhone,
    patientEmail,
    date,
    timeSlot,
    symptoms,
    notes
  }) {
    const cleanDoctorId = doctorId !== undefined && doctorId !== null && doctorId !== ''
      ? String(doctorId).trim()
      : '';
    if (cleanDoctorId && !DOCTOR_ID_REGEX.test(cleanDoctorId)) {
      throw createValidationError('Invalid doctor identifier.', 'INVALID_DOCTOR_ID');
    }

    const cleanDoctorName = typeof doctorName === 'string' ? doctorName.trim() : '';
    if (cleanDoctorName.length < 2 || cleanDoctorName.length > 120) {
      throw createValidationError('Valid doctor name is required.', 'MISSING_DOCTOR_NAME');
    }

    const cleanPatientName = typeof patientName === 'string' ? patientName.trim() : '';
    if (cleanPatientName.length < 2 || cleanPatientName.length > 100) {
      throw createValidationError('Patient name must be between 2 and 100 characters.', 'INVALID_PATIENT_NAME');
    }

    const cleanPhone = typeof patientPhone === 'string' ? patientPhone.trim() : '';
    if (cleanPhone.length < 8 || cleanPhone.length > 25 || !/^[+\d\s()-]+$/.test(cleanPhone)) {
      throw createValidationError('Valid contact phone number is required.', 'INVALID_PHONE');
    }

    const cleanEmail = typeof patientEmail === 'string' ? patientEmail.trim() : '';
    if (cleanEmail && (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail))) {
      throw createValidationError('Invalid email address format.', 'INVALID_EMAIL');
    }

    const cleanDate = typeof date === 'string' ? date.trim() : '';
    if (!isValidCalendarDate(cleanDate)) {
      throw createValidationError('Appointment date must be a valid YYYY-MM-DD calendar date.', 'INVALID_DATE');
    }
    if (cleanDate < getLocalTodayString()) {
      throw createValidationError('Appointment date cannot be in the past.', 'PAST_DATE');
    }

    const cleanTimeSlot = typeof timeSlot === 'string' ? timeSlot.trim() : '';
    if (cleanTimeSlot.length < 1 || cleanTimeSlot.length > 20 || !TIME_SLOT_REGEX.test(cleanTimeSlot)) {
      throw createValidationError('Valid time slot selection is required.', 'MISSING_TIME_SLOT');
    }

    // Resolve and validate catalog doctor when doctorId targets a directory doctor
    let resolvedDoctor = null;
    const isExternalOrAiDoctor = !cleanDoctorId || cleanDoctorId === 'doc_ext' || /^ai-[0-9]{1,3}$/.test(cleanDoctorId);
    if (cleanDoctorId && !isExternalOrAiDoctor) {
      resolvedDoctor = doctorService.getDoctorById(cleanDoctorId);
      if (!resolvedDoctor) {
        throw createValidationError('Specified doctor was not found in directory.', 'INVALID_DOCTOR');
      }
      if (resolvedDoctor.name.toLowerCase() !== cleanDoctorName.toLowerCase()) {
        throw createValidationError('Doctor ID does not match specified doctor name.', 'DOCTOR_MISMATCH');
      }
      const allowedSlots = new Set([...(resolvedDoctor.availableSlots || []), ...DEFAULT_UI_SLOTS]);
      if (!allowedSlots.has(cleanTimeSlot)) {
        throw createValidationError('Requested time slot is not offered for this doctor.', 'INVALID_TIME_SLOT');
      }
    }

    const effectiveDoctorId = cleanDoctorId || 'doc_ext';
    const effectiveDoctorName = (resolvedDoctor ? resolvedDoctor.name : cleanDoctorName).slice(0, 120);

    // Check slot collisions using normalized fields
    const existingBooking = db.findOne('appointments', a => {
      const matchDoc =
        (effectiveDoctorId !== 'doc_ext' && String(a.doctorId) === effectiveDoctorId) ||
        a.doctorName === effectiveDoctorName;
      const matchDate = a.date === cleanDate;
      const matchSlot = a.timeSlot === cleanTimeSlot;
      const isActive = a.status !== 'cancelled';
      return matchDoc && matchDate && matchSlot && isActive;
    });

    if (existingBooking) {
      throw createValidationError(
        `The selected slot ${cleanTimeSlot} on ${cleanDate} is already booked. Please choose another slot.`,
        'SLOT_UNAVAILABLE',
        409
      );
    }

    const appointment = {
      id: this.generateBookingReference(),
      doctorId: effectiveDoctorId,
      doctorName: effectiveDoctorName,
      doctorSpecialty: String(doctorSpecialty || resolvedDoctor?.specialty || 'General Medicine').trim().slice(0, 100),
      doctorArea: resolvedDoctor?.area || 'Clinic Location',
      consultationFee: resolvedDoctor?.consultationFee || 600,
      patientName: cleanPatientName.slice(0, 100),
      patientPhone: cleanPhone.slice(0, 25),
      patientEmail: cleanEmail ? cleanEmail.slice(0, 254) : null,
      date: cleanDate,
      timeSlot: cleanTimeSlot,
      symptoms: typeof symptoms === 'string' ? symptoms.trim().slice(0, 1000) : '',
      notes: typeof notes === 'string' ? notes.trim().slice(0, 500) : '',
      status: 'confirmed',
      bookedAt: new Date().toISOString()
    };

    const saved = db.insert('appointments', appointment);
    console.log(`[Appointment] Confirmed booking for doctor ${saved.doctorId} on ${saved.date} at ${saved.timeSlot}`);
    return saved;
  }

  /**
   * Retrieves bounded appointments matching query
   * @param {object} filters
   * @returns {Array<object>}
   */
  getAppointments({ patientPhone, doctorId, status, date, limit = 50 } = {}) {
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    return db.find('appointments', a => {
      if (patientPhone && a.patientPhone !== patientPhone) return false;
      if (doctorId && String(a.doctorId) !== String(doctorId)) return false;
      if (status && a.status !== status) return false;
      if (date && !String(a.date || '').startsWith(date)) return false;
      return true;
    })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, safeLimit);
  }

  /**
   * Retrieves single appointment by confirmation reference or ID
   * @param {string} id
   * @returns {object|null}
   */
  getAppointmentById(id) {
    return db.findOne('appointments', a => a.id === id);
  }

  /**
   * Cancels an appointment
   * @param {string} id
   * @param {string} [reason]
   * @returns {object}
   */
  cancelAppointment(id, reason = 'Cancelled by patient') {
    const appointment = this.getAppointmentById(id);
    if (!appointment) {
      const err = new Error(`Appointment with ID "${id}" was not found.`);
      err.statusCode = 404;
      err.code = 'APPOINTMENT_NOT_FOUND';
      throw err;
    }

    if (appointment.status === 'cancelled') {
      return appointment;
    }

    const updated = db.update('appointments', appointment.id, {
      status: 'cancelled',
      cancellationReason: reason,
      cancelledAt: new Date().toISOString()
    });

    console.log(`[Appointment] Cancelled booking for doctor ${appointment.doctorId} on ${appointment.date}`);
    return updated;
  }
}

module.exports = new AppointmentService();
