/* Starts the backend, the customer website and the admin website together (for your own computer). */
'use strict';
const { spawn } = require('child_process');
const jobs = [['backend/server.js'], ['frontend/serve.js', 'customer', '5173'], ['frontend/serve.js', 'admin', '5174']];
const kids = jobs.map((a) => spawn(process.execPath, a, { stdio: 'inherit', cwd: __dirname }));
const stop = () => kids.forEach((k) => k.kill());
process.on('SIGINT', stop); process.on('SIGTERM', stop);
kids.forEach((k) => k.on('exit', (c) => { if (c) { console.error('A part stopped (code ' + c + '). Stopping the rest.'); stop(); process.exitCode = c; } }));
