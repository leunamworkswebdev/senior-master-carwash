/* Settings. On your computer they come from config.json (created on first run).
   On Vercel they come from Environment Variables. Environment Variables always win. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FILE = path.join(__dirname, 'config.json');
const onVercel = !!process.env.VERCEL;
let cfg = {};
if (fs.existsSync(FILE)) {
  try { cfg = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch (e) { console.error('config.json is not valid JSON: ' + e.message); process.exit(1); }
} else if (!onVercel && !process.env.ADMIN_PASSWORD) {
  cfg = {
    adminPassword: crypto.randomBytes(9).toString('base64url'),
    port: 3000,
    customerOrigins: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    adminOrigins: ['http://localhost:5174', 'http://127.0.0.1:5174'],
    trustProxy: false,
    databaseFile: 'data/carwash.db',
    anthropicApiKey: '',
    anthropicModel: 'claude-haiku-5-5'
  };
  fs.writeFileSync(FILE, JSON.stringify(cfg, null, 2));
  console.log('\nFirst run: created config.json.\nYour ADMIN PASSWORD is: ' + cfg.adminPassword + '\n(You can change it in config.json.)\n');
}
const list = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim().replace(/\/+$/, '')).filter(Boolean);

module.exports = {
  PORT: +(process.env.PORT || cfg.port || 3000),
  ADMIN_PASSWORD: String(process.env.ADMIN_PASSWORD || cfg.adminPassword || ''),
  CUSTOMER_ORIGINS: list(process.env.CUSTOMER_ORIGINS || cfg.customerOrigins),
  ADMIN_ORIGINS: list(process.env.ADMIN_ORIGINS || cfg.adminOrigins),
  KEY: process.env.ANTHROPIC_API_KEY || cfg.anthropicApiKey || '',
  MODEL: process.env.ANTHROPIC_MODEL || cfg.anthropicModel || 'claude-haiku-5-5',
  TRUST_PROXY: process.env.TRUST_PROXY ? process.env.TRUST_PROXY === 'true' : (onVercel || !!cfg.trustProxy),
  DATABASE_FILE: path.resolve(__dirname, process.env.DATABASE_FILE || cfg.databaseFile || 'data/carwash.db')
};
