/**
 * Request Validation Middleware
 * Validates request bodies, parameters, and headers before passing to controllers.
 */

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function validateSymptomInput(req, res, next) {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request payload.',
      code: 'INVALID_BODY'
    });
  }
  const { symptoms } = req.body;
  if (!symptoms || typeof symptoms !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Please describe your symptoms with at least 3 characters.',
      code: 'INVALID_SYMPTOMS'
    });
  }
  const trimmed = symptoms.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, ' ').trim();
  if (trimmed.length < 3 || trimmed.length > 1000) {
    return res.status(400).json({
      success: false,
      error: 'Symptoms description must be between 3 and 1000 characters.',
      code: 'INVALID_SYMPTOMS'
    });
  }
  req.body.symptoms = trimmed;
  next();
}

const TIME_SLOT_REGEX = /^(0?[1-9]|1[0-2]):[0-5]\d\s(AM|PM)$/;
const DOCTOR_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;
const ALLOWED_CHAT_ROLES = new Set(['user', 'assistant', 'model']);

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function getLocalTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function validateAppointmentInput(req, res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request payload.',
      code: 'INVALID_BODY'
    });
  }

  const { doctorId, doctorName, doctorSpecialty, patientName, patientPhone, patientEmail, date, timeSlot, symptoms, notes } = req.body;

  if (doctorId !== undefined && doctorId !== null && doctorId !== '') {
    if (typeof doctorId !== 'string' && typeof doctorId !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Invalid doctor identifier.',
        code: 'INVALID_DOCTOR_ID'
      });
    }
    const cleanDoctorId = String(doctorId).trim();
    if (!DOCTOR_ID_REGEX.test(cleanDoctorId)) {
      return res.status(400).json({
        success: false,
        error: 'Doctor identifier must be 1 to 64 safe characters.',
        code: 'INVALID_DOCTOR_ID'
      });
    }
    req.body.doctorId = cleanDoctorId;
  } else {
    delete req.body.doctorId;
  }

  const cleanDoctorName = typeof doctorName === 'string' ? doctorName.trim() : '';
  if (cleanDoctorName.length < 2 || cleanDoctorName.length > 120) {
    return res.status(400).json({
      success: false,
      error: 'Valid doctor name is required.',
      code: 'MISSING_DOCTOR_NAME'
    });
  }
  req.body.doctorName = cleanDoctorName;

  if (doctorSpecialty !== undefined && doctorSpecialty !== null) {
    if (typeof doctorSpecialty !== 'string' || doctorSpecialty.trim().length > 100) {
      return res.status(400).json({
        success: false,
        error: 'Invalid doctor specialty.',
        code: 'INVALID_SPECIALTY'
      });
    }
    req.body.doctorSpecialty = doctorSpecialty.trim();
  }

  const cleanPatientName = typeof patientName === 'string' ? patientName.trim() : '';
  if (cleanPatientName.length < 2 || cleanPatientName.length > 100) {
    return res.status(400).json({
      success: false,
      error: 'Patient name must be between 2 and 100 characters.',
      code: 'INVALID_PATIENT_NAME'
    });
  }
  req.body.patientName = cleanPatientName;

  const cleanPhone = typeof patientPhone === 'string' ? patientPhone.trim() : '';
  if (cleanPhone.length < 8 || cleanPhone.length > 25 || !/^[+\d\s()-]+$/.test(cleanPhone)) {
    return res.status(400).json({
      success: false,
      error: 'Valid contact phone number is required.',
      code: 'INVALID_PHONE'
    });
  }
  req.body.patientPhone = cleanPhone;

  if (patientEmail !== undefined && patientEmail !== null && patientEmail !== '') {
    const cleanEmail = typeof patientEmail === 'string' ? patientEmail.trim() : '';
    if (!cleanEmail || cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email address format.',
        code: 'INVALID_EMAIL'
      });
    }
    req.body.patientEmail = cleanEmail;
  } else {
    req.body.patientEmail = '';
  }

  const cleanDate = typeof date === 'string' ? date.trim() : '';
  if (!isValidCalendarDate(cleanDate)) {
    return res.status(400).json({
      success: false,
      error: 'Appointment date must be a valid YYYY-MM-DD calendar date.',
      code: 'INVALID_DATE'
    });
  }

  if (cleanDate < getLocalTodayString()) {
    return res.status(400).json({
      success: false,
      error: 'Appointment date cannot be in the past.',
      code: 'PAST_DATE'
    });
  }
  req.body.date = cleanDate;

  const cleanTimeSlot = typeof timeSlot === 'string' ? timeSlot.trim() : '';
  if (cleanTimeSlot.length < 1 || cleanTimeSlot.length > 20 || !TIME_SLOT_REGEX.test(cleanTimeSlot)) {
    return res.status(400).json({
      success: false,
      error: 'Valid time slot selection is required (e.g., 10:00 AM).',
      code: 'MISSING_TIME_SLOT'
    });
  }
  req.body.timeSlot = cleanTimeSlot;

  if (symptoms !== undefined && symptoms !== null) {
    if (typeof symptoms !== 'string' || symptoms.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Symptoms note cannot exceed 1000 characters.',
        code: 'INVALID_SYMPTOMS'
      });
    }
    req.body.symptoms = symptoms.trim();
  }

  if (notes !== undefined && notes !== null) {
    if (typeof notes !== 'string' || notes.trim().length > 500) {
      return res.status(400).json({
        success: false,
        error: 'Notes cannot exceed 500 characters.',
        code: 'INVALID_NOTES'
      });
    }
    req.body.notes = notes.trim();
  }

  next();
}

function validateDoctorSearch(req, res, next) {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request payload.',
      code: 'INVALID_BODY'
    });
  }
  const { area, query, specialty } = req.body;
  const searchTarget = area || query;
  if (!searchTarget || typeof searchTarget !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Please enter a search query or area with at least 2 characters.',
      code: 'INVALID_SEARCH_QUERY'
    });
  }
  const trimmed = searchTarget.replace(/[\r\n\t\x00-\x1F\x7F]+/g, ' ').trim();
  if (trimmed.length < 2 || trimmed.length > 120) {
    return res.status(400).json({
      success: false,
      error: 'Search query must be between 2 and 120 characters.',
      code: 'INVALID_SEARCH_QUERY'
    });
  }
  if (specialty !== undefined && specialty !== null) {
    if (typeof specialty !== 'string' || specialty.trim().length > 80) {
      return res.status(400).json({
        success: false,
        error: 'Specialty filter cannot exceed 80 characters.',
        code: 'INVALID_SPECIALTY'
      });
    }
    req.body.specialty = specialty.replace(/[\r\n\t\x00-\x1F\x7F]+/g, ' ').trim();
  }
  if (area) req.body.area = trimmed;
  if (query) req.body.query = trimmed;
  next();
}

function validateChatMessage(req, res, next) {
  if (!isPlainObject(req.body)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request payload.',
      code: 'INVALID_BODY'
    });
  }
  const { message, history } = req.body;
  if (!message || typeof message !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Message content cannot be empty.',
      code: 'EMPTY_MESSAGE'
    });
  }
  const trimmed = message.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/g, ' ').trim();
  if (trimmed.length === 0 || trimmed.length > 1000) {
    return res.status(400).json({
      success: false,
      error: 'Message must be between 1 and 1000 characters.',
      code: 'INVALID_MESSAGE'
    });
  }
  if (history !== undefined) {
    if (!Array.isArray(history) || history.length > 20) {
      return res.status(400).json({
        success: false,
        error: 'Conversation history must be an array of at most 20 items.',
        code: 'INVALID_HISTORY'
      });
    }
    for (const item of history) {
      if (
        !isPlainObject(item) ||
        typeof item.role !== 'string' ||
        !ALLOWED_CHAT_ROLES.has(item.role) ||
        typeof item.content !== 'string' ||
        item.content.trim().length === 0 ||
        item.content.length > 1000
      ) {
        return res.status(400).json({
          success: false,
          error: 'Invalid conversation history item.',
          code: 'INVALID_HISTORY'
        });
      }
    }
  }
  req.body.message = trimmed;
  next();
}

module.exports = {
  validateSymptomInput,
  validateAppointmentInput,
  validateDoctorSearch,
  validateChatMessage
};
