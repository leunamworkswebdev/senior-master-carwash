/* Optional: copy bookings from the OLD data/bookings.json into the database.
   Usage:  node import-json.js path/to/bookings.json   (uses the local SQLite file) */
'use strict';
const fs = require('fs');
const path = require('path');
const { openDb } = require('./db.js');
const file = process.argv[2] || path.join(__dirname, 'data', 'bookings.json');
if (!fs.existsSync(file)) { console.error('File not found: ' + file); process.exit(1); }
const old = JSON.parse(fs.readFileSync(file, 'utf8'));
const norm = (v) => String(v).replace(/[^\d]/g, '').replace(/^63/, '0');
(async () => {
  const db = openDb(path.join(__dirname, 'data', 'carwash.db'));
  await db.init();
  let added = 0, skipped = 0;
  for (const b of old.bookings || []) {
    try {
      const r = await db.run(`INSERT OR IGNORE INTO bookings (reference, name, phone, phone_normalized, vehicle_type, vehicle_size, vehicle_model, plate, vehicle_text, service_id, service_label, category, booking_date, booking_time, price_value, price_text, notes, status, final_amount, created_at, updated_at, completed_at, ip)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        b.reference, b.name, b.phone, norm(b.phone), b.vehicleType, b.vehicleSize, b.vehicleModel, b.plate || '', b.vehicle, b.serviceId, b.service, b.category,
        b.date, b.time, b.priceValue == null ? null : b.priceValue, b.priceText, b.notes || '', b.status, b.finalAmount == null ? null : b.finalAmount,
        b.createdAt, b.updatedAt || b.createdAt, b.completedAt || null, b.ip || '');
      if (r.changes) added++; else skipped++;
    } catch (e) { skipped++; console.warn('Skipped ' + b.reference + ': ' + e.message); }
  }
  console.log('Imported ' + added + ' booking(s), skipped ' + skipped + '.');
})();
