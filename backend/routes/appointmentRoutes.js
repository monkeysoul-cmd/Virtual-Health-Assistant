/**
 * Appointment Booking & Management Routes
 */

const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { validateAppointmentInput } = require('../middleware/validate');
const rateLimiter = require('../middleware/rateLimiter');

// POST /api/appointments - Schedule a new appointment
router.post('/', rateLimiter, validateAppointmentInput, appointmentController.bookAppointment);

// GET /api/appointments - List appointments (?patientPhone, ?doctorId, ?status, ?date)
router.get('/', rateLimiter, appointmentController.getAppointments);

// GET /api/appointments/:id - Get appointment details by booking reference
router.get('/:id', rateLimiter, appointmentController.getAppointmentById);

// PATCH /api/appointments/:id/cancel - Cancel an existing appointment
router.patch('/:id/cancel', rateLimiter, appointmentController.cancelAppointment);

// DELETE /api/appointments/:id - Alternative cancellation method
router.delete('/:id', rateLimiter, appointmentController.cancelAppointment);

module.exports = router;
