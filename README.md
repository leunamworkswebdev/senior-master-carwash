# Senior Master Carwash

Three separate parts that talk to each other:

```
backend/            API + database (Node; runs locally or as Vercel functions)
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

## Going live on Vercel (free, no server to manage)
Three Vercel projects from the same GitHub repo:

| Project | Root Directory | What it is |
|---|---|---|
| customer | `frontend/customer` | customer website |
| admin (optional) | `frontend/admin` | admin website (or keep running it with `npm run admin`) |
| api | `backend` | the API (Vercel functions) |

The API stores its data in **Turso** (free hosted SQLite). On Vercel, set these Environment Variables on the **api** project:

| Name | Value |
|---|---|
| `TURSO_DATABASE_URL` | from Turso, looks like `libsql://your-db.turso.io` |
| `TURSO_AUTH_TOKEN` | the database token from Turso |
| `ADMIN_PASSWORD` | your admin password (8+ characters) |
| `CUSTOMER_ORIGINS` | your customer site address, e.g. `https://senior-master-carwash-customer.vercel.app` |
| `ADMIN_ORIGINS` | your admin address(es), comma separated, e.g. `http://localhost:5174` |

Then put the API's address in `API_BASE` inside `frontend/customer/config.js` (and `frontend/admin/config.js`), push, and test `https://YOUR-API.vercel.app/api/health`.

Note: Vercel's free Hobby plan is for personal, non-commercial use. Check Vercel's current terms before using it for a paying business.

On your own computer nothing changes: `npm run dev` uses a local SQLite file and needs no Turso account.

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
