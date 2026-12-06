/**
 * Request Validation Middleware
 * Validates request bodies, parameters, and headers before passing to controllers.
 */

function validateSymptomInput(req, res, next) {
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

function validateAppointmentInput(req, res, next) {
  const { doctorName, patientName, patientPhone, patientEmail, date, timeSlot, symptoms, notes } = req.body;

  if (!doctorName || typeof doctorName !== 'string' || doctorName.trim().length < 2 || doctorName.trim().length > 120) {
    return res.status(400).json({
      success: false,
      error: 'Valid doctor name is required.',
      code: 'MISSING_DOCTOR_NAME'
    });
  }

  if (!patientName || typeof patientName !== 'string' || patientName.trim().length < 2 || patientName.trim().length > 100) {
    return res.status(400).json({
      success: false,
      error: 'Patient name must be between 2 and 100 characters.',
      code: 'INVALID_PATIENT_NAME'
    });
  }

  const cleanPhone = typeof patientPhone === 'string' ? patientPhone.trim() : '';
  if (cleanPhone.length < 8 || cleanPhone.length > 25 || !/^[+\d\s()-]+$/.test(cleanPhone)) {
    return res.status(400).json({
      success: false,
      error: 'Valid contact phone number is required.',
      code: 'INVALID_PHONE'
    });
  }

  if (patientEmail !== undefined && patientEmail !== null && patientEmail !== '') {
    if (typeof patientEmail !== 'string' || patientEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patientEmail.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email address format.',
        code: 'INVALID_EMAIL'
      });
    }
  }

  if (!date || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
    return res.status(400).json({
      success: false,
      error: 'Appointment date must be formatted as YYYY-MM-DD.',
      code: 'INVALID_DATE'
    });
  }

  const appDate = new Date(date.trim());
  if (isNaN(appDate.getTime())) {
    return res.status(400).json({
      success: false,
      error: 'Invalid appointment date format.',
      code: 'INVALID_DATE'
    });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (appDate < today) {
    return res.status(400).json({
      success: false,
      error: 'Appointment date cannot be in the past.',
      code: 'PAST_DATE'
    });
  }

  if (!timeSlot || typeof timeSlot !== 'string' || timeSlot.trim().length > 20) {
    return res.status(400).json({
      success: false,
      error: 'Time slot selection is required.',
      code: 'MISSING_TIME_SLOT'
    });
  }

  if (symptoms && (typeof symptoms !== 'string' || symptoms.length > 1000)) {
    return res.status(400).json({
      success: false,
      error: 'Symptoms note cannot exceed 1000 characters.',
      code: 'INVALID_SYMPTOMS'
    });
  }

  if (notes && (typeof notes !== 'string' || notes.length > 500)) {
    return res.status(400).json({
      success: false,
      error: 'Notes cannot exceed 500 characters.',
      code: 'INVALID_NOTES'
    });
  }

  next();
}

function validateDoctorSearch(req, res, next) {
  const { area, query } = req.body;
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
  if (area) req.body.area = trimmed;
  if (query) req.body.query = trimmed;
  next();
}

function validateChatMessage(req, res, next) {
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
      if (!item || typeof item !== 'object' || typeof item.content !== 'string' || item.content.length > 1000) {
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
