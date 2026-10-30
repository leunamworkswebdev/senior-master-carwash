/* Runs the API on your computer:  node server.js   (Node 22.13+, nothing to install).
   On Vercel the same code runs through api/index.js instead. */
'use strict';
const http = require('http');
const C = require('./config.js');
const { handler, ready, db } = require('./app.js');

ready().then(() => {
  http.createServer(handler).listen(C.PORT, () => {
    console.log('Senior Master Carwash API running on http://localhost:' + C.PORT);
    console.log('Database:         ' + db.kind + ' (' + db.location + ')');
    console.log('Customer sites:   ' + (C.CUSTOMER_ORIGINS.join(', ') || '(none)'));
    console.log('Admin sites:      ' + (C.ADMIN_ORIGINS.join(', ') || '(none)'));
  });
}).catch((e) => { console.error('Could not open the database: ' + e.message); process.exit(1); });
