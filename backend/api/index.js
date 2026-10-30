/* Vercel entry point: every /api/... request is handled by app.js (see vercel.json). */
'use strict';
module.exports = require('../app.js').handler;
