/**
 * Virtual Health Assistant - Backend Server
 * Production-ready Express server orchestrating clinical triage, doctor directories,
 * appointment scheduling, and Google Gemini AI integration.
 */

const express = require('express');
const cors = require('cors');
const config = require('./config');
const logger = require('./middleware/logger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const apiRoutes = require('./routes');

const app = express();
app.disable('x-powered-by');
if (config.trustProxy !== false) {
  app.set('trust proxy', config.trustProxy);
}

// HTTP Security Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  if (req.path.startsWith('/api')) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  }
  next();
});

// CORS Configuration (restrict even in development to local loopback or explicit allowlist; never send credentials)
const allowWildcardCors = config.cors.origin.includes('*');
const isLocalDevOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like server-to-server, curl, or test runner)
    if (!origin) return callback(null, true);

    if (config.cors.origin.includes(origin) || (config.env === 'development' && isLocalDevOrigin(origin))) {
      return callback(null, true);
    }

    if (allowWildcardCors) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  credentials: false,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-gemini-api-key']
}));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// Request Logging
app.use(logger);

// Welcome / Root Ping
app.get('/', (req, res) => {
  res.json({
    name: 'Virtual Health Assistant API',
    status: 'online',
    version: '1.0.0',
    documentation: '/api/health/info',
    endpoints: {
      health: '/api/health',
      symptomsAssess: '/api/symptoms/assess',
      symptomsCatalog: '/api/symptoms/catalog',
      doctors: '/api/doctors',
      doctorSearch: '/api/doctors/search',
      appointments: '/api/appointments',
      virtualDoctorChat: '/api/chat'
    },
    timestamp: new Date().toISOString()
  });
});

// Mount Main API Router
app.use('/api', apiRoutes);

// Error Handling Handlers
app.use(notFoundHandler);
app.use(errorHandler);

// Start Server if invoked directly
if (require.main === module) {
  const server = app.listen(config.port, config.host, () => {
    console.log(`\n======================================================`);
    console.log(`🩺 Virtual Health Assistant Backend Server`);
    console.log(`======================================================`);
    console.log(`🚀 Server running on: http://${config.host === '0.0.0.0' ? 'localhost' : config.host}:${config.port}`);
    console.log(`🌐 Environment:       ${config.env}`);
    console.log(`🧠 Gemini AI Model:   ${config.gemini.model}`);
    console.log(`🔑 AI Key Status:     ${config.gemini.apiKey ? 'Configured ✅' : 'Missing (Will use offline fallback) ⚠️'}`);
    console.log(`📚 Health Diagnostics: http://localhost:${config.port}/api/health`);
    console.log(`======================================================\n`);
  });

  // Protect against Slowloris / lingering socket exhaustion
  server.requestTimeout = 30000;
  server.headersTimeout = 15000;
  server.keepAliveTimeout = 5000;

  // Graceful Shutdown (guard against duplicate signals)
  let shuttingDown = false;
  const handleExit = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n[Server] Received ${signal}. Gracefully closing HTTP server...`);
    server.close(() => {
      console.log('[Server] Closed all remaining connections. Process exited cleanly.');
      process.exit(0);
    });

    // Force shutdown if taking too long
    const forceTimer = setTimeout(() => {
      console.error('[Server] Could not close connections in time, forcefully shutting down.');
      process.exit(1);
    }, 5000);
    if (forceTimer.unref) forceTimer.unref();
  };

  process.on('SIGTERM', () => handleExit('SIGTERM'));
  process.on('SIGINT', () => handleExit('SIGINT'));
}

module.exports = app;
