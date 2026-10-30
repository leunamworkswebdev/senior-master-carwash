-- Senior Master Carwash - database for the whole system (SQLite).
-- Safe to run many times: it only creates what is missing and never overwrites your data.
-- The backend runs this file every time it starts. You can also run it by hand:
--     sqlite3 data/carwash.db < schema.sql

PRAGMA foreign_keys = ON;

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
INSERT OR IGNORE INTO settings (key, value) VALUES
  ('max_per_slot',   '10'),          -- maximum cars per hour
  ('max_days_ahead', '90'),          -- how far ahead customers may book
  ('time_zone',      'Asia/Manila');

/* ------------------------------------------------------------------ */
/* Catalog: vehicles, sizes, services, prices                          */
/* A service/size with NO row in service_prices means                  */
/* "Price to be confirmed".                                            */
/* ------------------------------------------------------------------ */
CREATE TABLE IF NOT EXISTS vehicle_types (
  id         TEXT PRIMARY KEY,
  label      TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS vehicle_sizes (
  id         TEXT PRIMARY KEY,
  label      TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS vehicle_type_sizes (
  vehicle_type TEXT NOT NULL REFERENCES vehicle_types (id),
  size         TEXT NOT NULL REFERENCES vehicle_sizes (id),
  PRIMARY KEY (vehicle_type, size)
);
CREATE TABLE IF NOT EXISTS services (
  id         TEXT PRIMARY KEY,
  label      TEXT NOT NULL,
  category   TEXT NOT NULL CHECK (category IN ('wash', 'detailing', 'other')),
  active     INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS service_vehicles (
  service_id   TEXT NOT NULL REFERENCES services (id),
  vehicle_type TEXT NOT NULL REFERENCES vehicle_types (id),
  PRIMARY KEY (service_id, vehicle_type)
);
CREATE TABLE IF NOT EXISTS service_prices (
  service_id TEXT NOT NULL REFERENCES services (id),
  size       TEXT NOT NULL REFERENCES vehicle_sizes (id),
  price      REAL NOT NULL CHECK (price >= 0),   -- Philippine pesos
  PRIMARY KEY (service_id, size)
);

INSERT OR IGNORE INTO vehicle_types (id, label, sort_order) VALUES
  ('motorcycle', 'Motorcycle', 1), ('taxi', 'Taxi', 2), ('car', 'Car', 3);

INSERT OR IGNORE INTO vehicle_sizes (id, label, sort_order) VALUES
  ('small', 'Small', 1), ('medium', 'Medium', 2), ('large', 'Large', 3),
  ('xl', 'Extra Large', 4), ('xxl', 'Extra XL', 5);

INSERT OR IGNORE INTO vehicle_type_sizes (vehicle_type, size) VALUES
  ('motorcycle', 'small'), ('motorcycle', 'medium'),
  ('taxi', 'small'), ('taxi', 'medium'),
  ('car', 'small'), ('car', 'medium'), ('car', 'large'), ('car', 'xl'), ('car', 'xxl');

INSERT OR IGNORE INTO services (id, label, category, sort_order) VALUES
  ('moto-wash',       'Wash + Tire Black',             'wash',      1),
  ('moto-wax',        'Wash & Wax (with Tire Black)',  'wash',      2),
  ('taxi-wash',       'Wash + Tire Black',             'wash',      3),
  ('car-b2z',         'Car Wash - Back 2 Zero',        'wash',      4),
  ('car-express',     'Express Wash',                  'wash',      5),
  ('car-ultimate',    'Ultimate Wash',                 'wash',      6),
  ('car-diamond',     'Diamond Wash',                  'wash',      7),
  ('interior',        'Interior Detailing',            'detailing', 8),
  ('exterior',        'Exterior Detailing',            'detailing', 9),
  ('other-buff',      'Machine Buff',                  'other',     10),
  ('other-vacuum',    'Vacuum',                        'other',     11),
  ('other-engine',    'Engine Wash',                   'other',     12),
  ('other-headlight', 'Headlight Restoration',         'other',     13),
  ('other-rain',      'Rain Water Marks Removal',      'other',     14);

INSERT OR IGNORE INTO service_vehicles (service_id, vehicle_type) VALUES
  ('moto-wash', 'motorcycle'), ('moto-wax', 'motorcycle'), ('taxi-wash', 'taxi'),
  ('car-b2z', 'car'), ('car-express', 'car'), ('car-ultimate', 'car'), ('car-diamond', 'car'),
  ('interior', 'car'), ('exterior', 'car'),
  ('other-buff', 'motorcycle'), ('other-buff', 'taxi'), ('other-buff', 'car'),
  ('other-vacuum', 'motorcycle'), ('other-vacuum', 'taxi'), ('other-vacuum', 'car'),
  ('other-engine', 'motorcycle'), ('other-engine', 'taxi'), ('other-engine', 'car'),
  ('other-headlight', 'motorcycle'), ('other-headlight', 'taxi'), ('other-headlight', 'car'),
  ('other-rain', 'motorcycle'), ('other-rain', 'taxi'), ('other-rain', 'car');

INSERT OR IGNORE INTO service_prices (service_id, size, price) VALUES
  ('moto-wash', 'small', 120), ('moto-wash', 'medium', 150),
  ('moto-wax', 'small', 150),  ('moto-wax', 'medium', 180),
  ('taxi-wash', 'medium', 120),
  ('car-b2z', 'small', 350), ('car-b2z', 'medium', 450), ('car-b2z', 'large', 450), ('car-b2z', 'xl', 550),
  ('car-express', 'small', 150), ('car-express', 'medium', 200), ('car-express', 'large', 220),
  ('car-express', 'xl', 270), ('car-express', 'xxl', 320),
  ('car-ultimate', 'small', 270), ('car-ultimate', 'medium', 380), ('car-ultimate', 'large', 420),
  ('car-ultimate', 'xl', 450), ('car-ultimate', 'xxl', 470),
  ('car-diamond', 'small', 700), ('car-diamond', 'medium', 800), ('car-diamond', 'large', 900),
  ('car-diamond', 'xl', 1000), ('car-diamond', 'xxl', 1100),
  ('interior', 'small', 3000), ('interior', 'medium', 3500), ('interior', 'large', 4000), ('interior', 'xl', 4500),
  ('exterior', 'small', 3500), ('exterior', 'medium', 4500), ('exterior', 'large', 5500), ('exterior', 'xl', 6500);

/* ------------------------------------------------------------------ */
/* Bookings (made on the customer site, managed on the admin site)     */
/* ------------------------------------------------------------------ */
CREATE TABLE IF NOT EXISTS bookings (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  reference        TEXT NOT NULL UNIQUE,                 -- e.g. SMC-AB3D-EF4G
  name             TEXT NOT NULL,
  phone            TEXT NOT NULL,
  phone_normalized TEXT NOT NULL,                        -- 09XXXXXXXXX, used to spot duplicates
  vehicle_type     TEXT NOT NULL REFERENCES vehicle_types (id),
  vehicle_size     TEXT NOT NULL REFERENCES vehicle_sizes (id),
  vehicle_model    TEXT NOT NULL,
  plate            TEXT NOT NULL DEFAULT '',
  vehicle_text     TEXT NOT NULL,                        -- readable summary shown to staff
  service_id       TEXT NOT NULL REFERENCES services (id),
  service_label    TEXT NOT NULL,                        -- name at the time of booking
  category         TEXT NOT NULL CHECK (category IN ('wash', 'detailing', 'other')),
  booking_date     TEXT NOT NULL CHECK (booking_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  booking_time     TEXT NOT NULL CHECK (booking_time GLOB '[0-2][0-9]:00'),
  price_value      REAL,                                 -- NULL = price to be confirmed
  price_text       TEXT NOT NULL,
  notes            TEXT NOT NULL DEFAULT '',
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  final_amount     REAL CHECK (final_amount IS NULL OR final_amount >= 0),
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  completed_at     TEXT,
  ip               TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_bookings_slot   ON bookings (booking_date, booking_time);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_phone  ON bookings (phone_normalized);
-- One customer cannot hold the same hour twice (cancelled bookings do not count).
CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_active_slot_phone
  ON bookings (booking_date, booking_time, phone_normalized) WHERE status <> 'cancelled';

-- History of everything that happened to a booking.
CREATE TABLE IF NOT EXISTS booking_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id  INTEGER NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  event       TEXT NOT NULL,            -- created | status | amount | cancelled_by_customer
  from_status TEXT,
  to_status   TEXT,
  amount      REAL,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_booking ON booking_events (booking_id);

/* ------------------------------------------------------------------ */
/* Admin sign-in sessions (only a hash of the token is stored)         */
/* ------------------------------------------------------------------ */
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,          -- milliseconds since 1970
  expires_at INTEGER NOT NULL,
  ip         TEXT NOT NULL DEFAULT ''
);

/* ------------------------------------------------------------------ */
/* Rate limiting (stops password guessing and booking spam)            */
/* ------------------------------------------------------------------ */
CREATE TABLE IF NOT EXISTS rate_events (
  key TEXT NOT NULL,
  at  INTEGER NOT NULL                  -- milliseconds since 1970
);
CREATE INDEX IF NOT EXISTS idx_rate_events ON rate_events (key, at);

/* ------------------------------------------------------------------ */
/* Ready-made reports (open them in any SQLite viewer)                 */
/* ------------------------------------------------------------------ */
CREATE VIEW IF NOT EXISTS v_earnings_monthly AS
  SELECT substr(booking_date, 1, 7) AS month, COUNT(*) AS jobs, ROUND(SUM(final_amount), 2) AS earnings
  FROM bookings WHERE status = 'completed' AND final_amount IS NOT NULL GROUP BY 1 ORDER BY 1;

CREATE VIEW IF NOT EXISTS v_earnings_yearly AS
  SELECT substr(booking_date, 1, 4) AS year, COUNT(*) AS jobs, ROUND(SUM(final_amount), 2) AS earnings
  FROM bookings WHERE status = 'completed' AND final_amount IS NOT NULL GROUP BY 1 ORDER BY 1;

CREATE VIEW IF NOT EXISTS v_hourly_load AS
  SELECT booking_date, booking_time, COUNT(*) AS cars
  FROM bookings WHERE status <> 'cancelled' GROUP BY booking_date, booking_time;
