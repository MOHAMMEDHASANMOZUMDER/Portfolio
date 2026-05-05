/**
 * FieldPulse — Express Server Entry Point
 * Works both locally (node index.js) and on Vercel (serverless export)
 */
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { init: initDb } = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Track if DB is initialized (for serverless cold starts)
let dbInitialized = false;
async function ensureDb() {
  if (!dbInitialized) {
    await initDb();
    dbInitialized = true;
  }
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure DB is ready before handling any request
app.use(async (req, res, next) => {
  try {
    await ensureDb();
    next();
  } catch (err) {
    console.error('Database init error:', err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

// Serve static frontend (local dev only — Vercel serves from public/ directly)
if (!process.env.VERCEL) {
  app.use(express.static(path.join(__dirname, '..', 'public')));
}

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/photos', require('./routes/photos'));
app.use('/api/signatures', require('./routes/signatures'));
app.use('/api/routes', require('./routes/routes'));
app.use('/api/sync', require('./routes/sync'));

app.get('/api/config', (req, res) => {
  const forwardedProto = req.headers['x-forwarded-proto'] || req.protocol;
  const forwardedHost = req.headers['x-forwarded-host'] || req.get('host');
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    appUrl: process.env.APP_URL || `${forwardedProto}://${forwardedHost}`,
    vercel: Boolean(process.env.VERCEL),
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now(), version: '1.0.0' });
});

// SPA fallback (local dev only)
if (!process.env.VERCEL) {
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api/')) {
      res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
    }
  });
}

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Local development: start listening
if (!process.env.VERCEL) {
  ensureDb().then(() => {
    app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════╗
║                                          ║
║   ⚡ FieldPulse Server                   ║
║   Running on http://localhost:${PORT}    ║
║   Database: Neon PostgreSQL              ║
║                                          ║
╚══════════════════════════════════════════╝
      `);
    });
  }).catch(err => {
    console.error('Failed to start:', err);
    process.exit(1);
  });
}

// Export for Vercel serverless
module.exports = app;
