/* Opens the SQLite database and makes sure every table from schema.sql exists.
   Uses Node's built-in SQLite (node:sqlite), so there is nothing to install. Needs Node 22.13 or newer. */
'use strict';
const fs = require('fs');
const path = require('path');

let DatabaseSync;
try { ({ DatabaseSync } = require('node:sqlite')); }
catch (e) {
  console.error('This backend needs Node.js 22.13 or newer (built-in SQLite). You have ' + process.version + '.\nDownload the LTS version from https://nodejs.org and try again.');
  process.exit(1);
}

function openDb(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
  return db;
}

module.exports = { openDb };
