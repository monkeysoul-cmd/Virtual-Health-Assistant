/**
 * Appointment Controller
 */

const appointmentService = require('../services/appointmentService');

function bookAppointment(req, res, next) {
  try {
    const booking = appointmentService.bookAppointment(req.body);
    res.status(201).json({
      success: true,
      message: 'Appointment successfully confirmed and scheduled.',
      data: booking
    });
  } catch (err) {
    next(err);
  }
}

const BOOKING_ID_REGEX = /^VHA-[A-Z0-9]{6,24}$/;

function getSingleQueryString(value) {
  if (value === undefined) return { valid: true, value: '' };
  if (typeof value !== 'string') return { valid: false, value: '' };
  return { valid: true, value: value.trim() };
}

function getAppointments(req, res, next) {
  try {
    const phoneParam = getSingleQueryString(req.query.patientPhone);
    const doctorParam = getSingleQueryString(req.query.doctorId);
    const statusParam = getSingleQueryString(req.query.status);
    const dateParam = getSingleQueryString(req.query.date);
    const bookingIdParam = getSingleQueryString(req.query.bookingId);

    if (!phoneParam.valid || !doctorParam.valid || !statusParam.valid || !dateParam.valid || !bookingIdParam.valid) {
      return res.status(400).json({
        success: false,
        error: 'Duplicate or invalid query parameters are not permitted.',
        code: 'INVALID_QUERY_PARAM'
      });
    }

    const cleanPhone = phoneParam.value;
    const cleanDoctorId = doctorParam.value;
    const cleanStatus = statusParam.value || undefined;
    const cleanDate = dateParam.value || undefined;
    const cleanBookingId = bookingIdParam.value ? bookingIdParam.value.toUpperCase() : '';

    if (!cleanPhone && !cleanDoctorId) {
      return res.status(400).json({
        success: false,
        error: 'A filter parameter (patientPhone or doctorId) is required.',
        code: 'MISSING_FILTER'
      });
    }

    // Require matching booking reference when requesting full patient PII by phone
    if (cleanPhone) {
      if (!BOOKING_ID_REGEX.test(cleanBookingId)) {
        return res.status(403).json({
          success: false,
          error: 'A valid bookingId confirmation reference is required alongside patientPhone.',
          code: 'OWNERSHIP_VERIFICATION_REQUIRED'
        });
      }

      const list = appointmentService
        .getAppointments({
          patientPhone: cleanPhone,
          doctorId: cleanDoctorId || undefined,
          status: cleanStatus,
          date: cleanDate
        })
        .filter(a => a.id === cleanBookingId);

      return res.json({
        success: true,
        data: list,
        count: list.length
      });
    }

    // Public doctor slot occupancy query: return strict non-PII allowlist only
    const list = appointmentService.getAppointments({
      doctorId: cleanDoctorId,
      status: cleanStatus,
      date: cleanDate
    });

    const publicSlots = list.map(a => ({
      doctorId: a.doctorId,
      doctorName: a.doctorName,
      date: a.date,
      timeSlot: a.timeSlot,
      status: a.status
    }));

    res.json({
      success: true,
      data: publicSlots,
      count: publicSlots.length
    });
  } catch (err) {
    next(err);
  }
}

function getAppointmentById(req, res, next) {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id.trim().toUpperCase() : '';
    if (!BOOKING_ID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid booking reference format.',
        code: 'INVALID_BOOKING_ID'
      });
    }

    const appointment = appointmentService.getAppointmentById(id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        error: `Appointment "${id}" not found.`,
        code: 'APPOINTMENT_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: appointment
    });
  } catch (err) {
    next(err);
  }
}

function cancelAppointment(req, res, next) {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id.trim().toUpperCase() : '';
    if (!BOOKING_ID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid booking reference format.',
        code: 'INVALID_BOOKING_ID'
      });
    }

    const rawReason = req.body?.reason;
    const cleanReason = typeof rawReason === 'string'
      ? rawReason.replace(/[\r\n\x00-\x1F\x7F]+/g, ' ').trim().slice(0, 300)
      : '';
    const reason = cleanReason || undefined;

    const cancelled = appointmentService.cancelAppointment(id, reason);
    res.json({
      success: true,
      message: 'Appointment successfully cancelled.',
      data: cancelled
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  bookAppointment,
  getAppointments,
  getAppointmentById,
  cancelAppointment
};
