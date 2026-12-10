/**
 * Health & Diagnostics Controller
 */

const os = require('os');
const config = require('../config');
const { commonConditions, commonSymptoms } = require('../data/medicalCatalog');
const { doctors } = require('../data/doctorData');
const db = require('../config/db');

function getHealth(req, res) {
  const memoryUsage = process.memoryUsage();
  
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    server: {
      nodeVersion: process.version,
      platform: process.platform,
      memoryRssMb: Math.round(memoryUsage.rss / (1024 * 1024)),
      memoryHeapMb: Math.round(memoryUsage.heapUsed / (1024 * 1024))
    },
    services: {
      geminiAi: Boolean(config.gemini.apiKey),
      database: 'connected'
    }
  });
}

let cachedCount = 0;
let cachedCountExpiresAt = 0;
const COUNT_CACHE_TTL_MS = 5000;

function getAppointmentsCountSafe() {
  const now = Date.now();
  if (now < cachedCountExpiresAt) {
    return cachedCount;
  }
  try {
    cachedCount = db.readCollection('appointments').length;
    cachedCountExpiresAt = now + COUNT_CACHE_TTL_MS;
  } catch {
    // Keep last known count if storage is temporarily unavailable
  }
  return cachedCount;
}

function getSystemInfo(req, res) {
  const appointmentsCount = getAppointmentsCountSafe();

  res.json({
    success: true,
    platform: 'Virtual Health Assistant Backend API',
    version: '1.0.0',
    capabilities: {
      symptomTriage: true,
      aiDiagnostics: Boolean(config.gemini.apiKey),
      doctorDirectory: true,
      appointmentBooking: true,
      virtualDoctorChat: true
    },
    statistics: {
      totalDoctors: doctors.length,
      supportedConditions: Object.keys(commonConditions).length,
      catalogSymptoms: commonSymptoms.length,
      appointmentsBooked: appointmentsCount
    }
  });
}

module.exports = {
  getHealth,
  getSystemInfo
};
