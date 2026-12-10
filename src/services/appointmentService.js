/**
 * Appointment Service (Frontend / Server Actions Bridge)
 * Decouples Next.js UI from direct backend filesystem imports.
 * Communicates via HTTP REST API with fallback to internal service when co-located.
 */

import { apiClient, ApiError } from './api/apiClient';
import { appointmentBookingSchema } from '@/schemas/appointmentSchema';

export const appointmentService = {
  /**
   * Book an appointment with a specialist
   * @param {Object} data
   * @returns {Promise<{ success: boolean, booking?: Object, error?: string }>}
   */
  async bookAppointment(data) {
    // 1. Schema Validation
    const validation = appointmentBookingSchema.safeParse(data);
    if (!validation.success) {
      const msg = validation.error.errors.map(e => e.message).join(', ');
      return { success: false, error: msg };
    }

    // 2. Try REST API call first
    try {
      const response = await apiClient('/api/appointments', {
        method: 'POST',
        body: JSON.stringify(validation.data),
        timeoutMs: 4000,
      });

      const booking = response?.data || response?.appointment;
      if (response && response.success && booking) {
        return { success: true, booking };
      }
    } catch (apiErr) {
      // Never bypass HTTP 400/403/404/409/429 backend rejections via server fallback
      const isTransportFailure =
        !(apiErr instanceof ApiError) ||
        apiErr.status === 408 ||
        apiErr.status >= 500;

      if (isTransportFailure && typeof window === 'undefined') {
        try {
          // Dynamic require only executed on server-side when Express REST backend is unreachable
          const backendAppointmentService = require('../../backend/services/appointmentService');
          const booking = backendAppointmentService.bookAppointment(validation.data);
          return { success: true, booking };
        } catch (fallbackErr) {
          const isClientFault = fallbackErr?.statusCode >= 400 && fallbackErr?.statusCode < 500;
          return {
            success: false,
            error: isClientFault
              ? fallbackErr.message
              : 'Could not schedule appointment. Please try again.',
          };
        }
      }

      return {
        success: false,
        error: apiErr.message || 'Could not connect to appointment service.',
      };
    }

    return { success: false, error: 'Failed to schedule appointment.' };
  },

  /**
   * Fetch booked appointment by ID
   * @param {string} id
   * @returns {Promise<Object|null>}
   */
  async getAppointmentById(id) {
    if (typeof id !== 'string' || !/^VHA-[A-Z0-9]{6,24}$/i.test(id.trim())) {
      return null;
    }
    try {
      const response = await apiClient(`/api/appointments/${encodeURIComponent(id.trim().toUpperCase())}`);
      return response?.data || response?.appointment || null;
    } catch {
      return null;
    }
  }
};

export default appointmentService;
