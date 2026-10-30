/* Database layer. One small interface, two engines:
   - On your computer: a local SQLite file (Node's built-in SQLite, nothing to install).
   - On Vercel: Turso (hosted SQLite), used automatically when TURSO_DATABASE_URL is set.
   The tables are defined in schema.sql. */
'use strict';
const fs = require('fs');
const path = require('path');

const schemaSql = () => fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
const norm = (p) => p.map((v) => (v === undefined ? null : v));

/* Splits schema.sql into single statements (comments removed). */
function splitSql(text) {
  const noBlock = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const noLine = noBlock.split('\n').map((l) => l.replace(/--.*$/, '')).join('\n');
  return noLine.split(';').map((s) => s.trim()).filter(Boolean);
}

function openTurso(url, authToken) {
  const { createClient } = require('@libsql/client');
  const client = createClient({ url, authToken });
  const toObjects = (rs) => rs.rows.map((r) => { const o = {}; rs.columns.forEach((c, i) => { o[c] = r[i]; }); return o; });
  const db = {
    kind: 'turso',
    location: url,
    async all(sql, ...p) { return toObjects(await client.execute({ sql, args: norm(p) })); },
    async one(sql, ...p) { return (await db.all(sql, ...p))[0]; },
    async run(sql, ...p) {
      const r = await client.execute({ sql, args: norm(p) });
      return { changes: r.rowsAffected, lastInsertRowid: r.lastInsertRowid == null ? null : Number(r.lastInsertRowid) };
    },
    async init() {
      const t = await db.one("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'bookings'");
      if (t) return;
      const stmts = splitSql(schemaSql()).filter((s) => !/^PRAGMA/i.test(s));
      await client.batch(stmts, 'write');
    }
  };
  return db;
}

function openSqlite(file) {
  let DatabaseSync;
  try { ({ DatabaseSync } = require('node:sqlite')); }
  catch (e) {
    console.error('This backend needs Node.js 22.13 or newer (built-in SQLite). You have ' + process.version + '.\nDownload the LTS version from https://nodejs.org and try again.');
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const cache = new Map();
  const prep = (sql) => { let s = cache.get(sql); if (!s) { s = raw.prepare(sql); cache.set(sql, s); } return s; };
  return {
    kind: 'sqlite',
    location: file,
    async all(sql, ...p) { return prep(sql).all(...norm(p)).map((r) => Object.assign({}, r)); },
    async one(sql, ...p) { const r = prep(sql).get(...norm(p)); return r ? Object.assign({}, r) : undefined; },
    async run(sql, ...p) { const r = prep(sql).run(...norm(p)); return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) }; },
    async init() { raw.exec(schemaSql()); }
  };
}

function openDb(file) {
  if (process.env.TURSO_DATABASE_URL) return openTurso(process.env.TURSO_DATABASE_URL, process.env.TURSO_AUTH_TOKEN);
  return openSqlite(file);
}

module.exports = { openDb, splitSql };
