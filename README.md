# Senior Master Carwash

Three separate parts that talk to each other:

```
backend/            API + database (Node, no packages to install)
  server.js         the API
  schema.sql        the SQL database definition (tables, prices, reports)
  data/carwash.db   the database file (created on first start)
frontend/
  customer/         customer website (booking)      -> its own domain
  admin/            admin website (bookings, calendar, earnings) -> its own domain
  serve.js          tiny server to try the sites on your computer
```

## Run it on your computer
Needs **Node.js 22.13 or newer** (https://nodejs.org, LTS).

```
npm run dev
```
- Customer site: http://localhost:5173
- Admin site:    http://localhost:5174
- Backend API:   http://localhost:3000

The first start creates `backend/config.json` and prints your **admin password** in the console. You can change it in that file.

Or start each part in its own terminal: `npm run backend`, `npm run customer`, `npm run admin`.

> Open the sites through those addresses. Opening the .html files by double-click (or from another tool on a different port) cannot reach the backend. That was the cause of "Cannot reach the server."

## How the two domains connect
Each frontend has a `config.js` with `API_BASE` (where the backend is). The backend allows only the addresses listed in `backend/config.json`:

- `customerOrigins`: websites allowed to use the booking API
- `adminOrigins`: websites allowed to use the admin API (also needs the password)

Admin sign-in returns a token that the admin site sends with every request. Both sites read and write the same database, so a booking made on the customer site shows up on the admin site right away.

## Going live
1. Put the backend on a server (HTTPS), e.g. `https://api.yourdomain.com`. Set `trustProxy: true` if it sits behind a proxy.
2. In `backend/config.json` set `customerOrigins` and `adminOrigins` to your real domains (no trailing slash).
3. In `frontend/customer/config.js` and `frontend/admin/config.js` set `API_BASE` to the backend address.
4. Upload the contents of `frontend/customer` to your customer domain and `frontend/admin` to your admin domain (any static host).
5. Back up `backend/data/carwash.db` regularly.

## The database
`backend/schema.sql` defines everything: settings, vehicle types and sizes, services and prices, bookings, booking history, admin sessions, and report views (`v_earnings_monthly`, `v_earnings_yearly`, `v_hourly_load`). It runs on every start and never overwrites your data. Open `carwash.db` with any SQLite viewer (for example DB Browser for SQLite).

Common changes (run in a SQLite viewer):
```sql
UPDATE settings SET value = '15' WHERE key = 'max_per_slot';          -- cars per hour
UPDATE service_prices SET price = 180 WHERE service_id = 'car-express' AND size = 'small';
INSERT OR REPLACE INTO service_prices VALUES ('taxi-wash', 'small', 100);  -- set a price that was "to be confirmed"
```
Booking prices come from the database. The price tables written in `frontend/customer/index.html` are plain text, so update them too if you change prices.

Have old bookings in `bookings.json`? `node backend/import-json.js path/to/bookings.json`
