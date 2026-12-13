/**
 * Doctor Directory & Availability Controller
 */

const doctorService = require('../services/doctorService');

const DOCTOR_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

function getSingleQueryParam(val) {
  if (val === undefined) return { valid: true, value: undefined };
  if (typeof val !== 'string') return { valid: false, value: undefined };
  return { valid: true, value: val.trim() };
}

function getDoctors(req, res, next) {
  try {
    const specParam = getSingleQueryParam(req.query.specialty);
    const areaParam = getSingleQueryParam(req.query.area);
    const cityParam = getSingleQueryParam(req.query.city);
    const limitParam = getSingleQueryParam(req.query.limit);
    const offsetParam = getSingleQueryParam(req.query.offset);

    if (!specParam.valid || !areaParam.valid || !cityParam.valid || !limitParam.valid || !offsetParam.valid) {
      return res.status(400).json({
        success: false,
        error: 'Duplicate or invalid query parameters are not permitted.',
        code: 'INVALID_QUERY_PARAM'
      });
    }

    const rawLimit = parseInt(limitParam.value, 10);
    const rawOffset = parseInt(offsetParam.value, 10);
    const parsedLimit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 50;
    const parsedOffset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset) : 0;

    const doctorsList = doctorService.getAllDoctors({
      specialty: specParam.value ? specParam.value.slice(0, 100) : undefined,
      area: areaParam.value ? areaParam.value.slice(0, 100) : undefined,
      city: cityParam.value ? cityParam.value.slice(0, 100) : undefined,
      limit: parsedLimit,
      offset: parsedOffset
    });

    res.json({
      success: true,
      data: doctorsList,
      total: doctorsList.length
    });
  } catch (err) {
    next(err);
  }
}

function getDoctorById(req, res, next) {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!DOCTOR_ID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid doctor identifier format.',
        code: 'INVALID_DOCTOR_ID'
      });
    }
    const doctor = doctorService.getDoctorById(id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        error: `Doctor with ID "${id}" was not found.`,
        code: 'DOCTOR_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: doctor
    });
  } catch (err) {
    next(err);
  }
}

async function searchDoctors(req, res, next) {
  try {
    const { area, specialty, query } = req.body;
    const rawHeaderKey = req.headers['x-gemini-api-key'];
    const apiKey = Array.isArray(rawHeaderKey) ? rawHeaderKey[0] : (rawHeaderKey ?? req.body.apiKey);

    const result = await doctorService.searchDoctors({
      area,
      specialty,
      query,
      apiKey
    });

    res.json({
      success: true,
      data: result.doctors,
      source: result.source
    });
  } catch (err) {
    next(err);
  }
}

function getSpecialties(req, res, next) {
  try {
    const list = doctorService.getSpecialties();
    res.json({
      success: true,
      data: list
    });
  } catch (err) {
    next(err);
  }
}

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function getDoctorSlots(req, res, next) {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!DOCTOR_ID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid doctor identifier format.',
        code: 'INVALID_DOCTOR_ID'
      });
    }

    const isAiDoctor = /^ai-[0-9]{1,3}$/.test(id);
    if (!isAiDoctor && !doctorService.getDoctorById(id)) {
      return res.status(404).json({
        success: false,
        error: `Doctor with ID "${id}" was not found.`,
        code: 'DOCTOR_NOT_FOUND'
      });
    }

    const { date } = req.query;

    if (date !== undefined && (typeof date !== 'string' || !isValidCalendarDate(date.trim()))) {
      return res.status(400).json({
        success: false,
        error: 'Date must be a valid YYYY-MM-DD calendar date.',
        code: 'INVALID_DATE'
      });
    }

    const targetDate = date ? date.trim() : new Date().toISOString().split('T')[0];
    const availability = doctorService.getDoctorSlots(id, targetDate);

    res.json({
      success: true,
      data: availability
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDoctors,
  getDoctorById,
  searchDoctors,
  getSpecialties,
  getDoctorSlots
};
