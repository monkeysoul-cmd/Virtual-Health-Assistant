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

const BOOKING_ID_REGEX = /^VHA-[A-Z0-9]{6}$/;

function getAppointments(req, res, next) {
  try {
    const { patientPhone, doctorId, status, date } = req.query;

    if (!patientPhone && !doctorId) {
      return res.status(400).json({
        success: false,
        error: 'A filter parameter (patientPhone or doctorId) is required.',
        code: 'MISSING_FILTER'
      });
    }

    const list = appointmentService.getAppointments({
      patientPhone: typeof patientPhone === 'string' ? patientPhone.trim() : undefined,
      doctorId: typeof doctorId === 'string' ? doctorId.trim() : undefined,
      status: typeof status === 'string' ? status.trim() : undefined,
      date: typeof date === 'string' ? date.trim() : undefined
    });

    // Redact patient PII when querying by doctorId without patientPhone
    const safeList = patientPhone
      ? list
      : list.map(({ patientPhone: _p, patientEmail: _e, symptoms: _s, notes: _n, ...publicSlot }) => publicSlot);

    res.json({
      success: true,
      data: safeList,
      count: safeList.length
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
    const reason = typeof rawReason === 'string' && rawReason.trim()
      ? rawReason.trim().slice(0, 300)
      : undefined;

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
