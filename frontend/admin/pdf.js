/* Senior Master Carwash - turns the bookings CSV into a PDF, right in the browser.
   No libraries and no network: it writes the PDF file format directly (Helvetica, A4 landscape).
   Used by admin.js:  SMC_PDF.fromCsv(csvText, { generated: new Date() }) -> Uint8Array */
(function (root) {
  'use strict';

  /* Helvetica glyph widths (1/1000 em) for character codes 32..255 (Windows-1252). */
  const W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 761, 556, 0, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, 667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500];
  const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 761, 556, 0, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, 0, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 0, 500, 667, 278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, 722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, 556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556];

  /* ---------- CSV ---------- */
  function parseCsv(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x !== ''));
  }
  /* The server puts a ' in front of cells that start with = + - @ so spreadsheets cannot run them; a PDF does not need it. */
  const unguard = (v) => (/^'[=@\t\r+\-]/.test(v) ? v.slice(1) : v);

  /* ---------- Text helpers ---------- */
  const CP1252 = { 0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F };
  /* The built-in PDF font cannot draw the peso sign, so it is written as "PHP ". Anything else it cannot draw becomes "?". */
  function clean(str) {
    let out = '';
    const s = String(str == null ? '' : str).replace(/\u20B1\s?/g, 'PHP ');
    for (const ch of (s.normalize ? s.normalize('NFC') : s)) {
      const c = ch.codePointAt(0);
      if (c === 9 || c === 10 || c === 13) out += ' ';
      else if (c < 32 || c === 127) continue;
      else if (c <= 126 || (c >= 160 && c <= 255)) out += String.fromCharCode(c);
      else if (CP1252[c]) out += String.fromCharCode(CP1252[c]);
      else out += '?';
    }
    return out.replace(/ {2,}/g, ' ').trim();
  }
  function tw(s, bold, size) {
    const t = bold ? W_BOLD : W_REG; let w = 0;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c >= 32 && c <= 255) w += t[c - 32]; }
    return (w * size) / 1000;
  }
  function wrap(s, bold, size, maxW) {
    s = clean(s);
    if (!s) return [''];
    const lines = []; let cur = '';
    s.split(' ').forEach((w0) => {
      let word = w0;
      if (!word) return;
      while (tw(word, bold, size) > maxW) {            /* a single very long word is split */
        if (cur) { lines.push(cur); cur = ''; }
        let k = 1; while (k < word.length && tw(word.slice(0, k + 1), bold, size) <= maxW) k++;
        lines.push(word.slice(0, k)); word = word.slice(k);
      }
      if (!word) return;
      const trial = cur ? cur + ' ' + word : word;
      if (tw(trial, bold, size) <= maxW) cur = trial; else { lines.push(cur); cur = word; }
    });
    if (cur || !lines.length) lines.push(cur);
    return lines;
  }
  const esc = (s) => s.replace(/[\\()]/g, '\\$&');
  const num = (n) => (Math.round(n * 100) / 100).toString();
  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => num(v / 255)).join(' '); }

  /* ---------- Page builder ---------- */
  const PW = 841.89, PH = 595.28, M = 28;
  function Page() { this.ops = []; }
  Page.prototype.rect = function (x, y, w, h, color) { this.ops.push(rgb(color) + ' rg ' + num(x) + ' ' + num(PH - y - h) + ' ' + num(w) + ' ' + num(h) + ' re f'); };
  Page.prototype.line = function (x1, y1, x2, y2, color, width) { this.ops.push(rgb(color) + ' RG ' + num(width || 0.5) + ' w ' + num(x1) + ' ' + num(PH - y1) + ' m ' + num(x2) + ' ' + num(PH - y2) + ' l S'); };
  /* y is the text baseline measured from the top of the page */
  Page.prototype.text = function (x, y, str, size, bold, color) {
    if (!str) return;
    this.ops.push('BT ' + rgb(color || '#1a1a1d') + ' rg /' + (bold ? 'F2' : 'F1') + ' ' + num(size) + ' Tf ' + num(x) + ' ' + num(PH - y) + ' Td (' + esc(str) + ') Tj ET');
  };

  /* ---------- File writer ---------- */
  function writePdf(pages, info) {
    const objs = [];                                    /* objs[i] is object number i + 1 */
    const kids = pages.map((_, i) => (6 + i * 2) + ' 0 R').join(' ');
    objs.push('<< /Type /Catalog /Pages 2 0 R >>');
    objs.push('<< /Type /Pages /Kids [' + kids + '] /Count ' + pages.length + ' >>');
    objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    objs.push('<< /Title (' + esc(clean(info.title)) + ') /Author (Senior Master Carwash) /Producer (Senior Master Carwash admin) /CreationDate (' + info.date + ') >>');
    pages.forEach((p, i) => {
      const content = p.ops.join('\n');
      objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + num(PW) + ' ' + num(PH) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (7 + i * 2) + ' 0 R >>');
      objs.push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    });
    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const off = [];
    objs.forEach((o, i) => { off.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
    off.forEach((o) => { out += String(o).padStart(10, '0') + ' 00000 n \n'; });
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return bytes;
  }

  /* ---------- The report ---------- */
  const COLS = { Reference: 78, Date: 52, Time: 42, Name: 68, Phone: 56, Vehicle: 80, Service: 74, Status: 46, 'Estimated price': 58, 'Final amount': 56, Notes: 98, Created: 74 };
  const STATUS_COLOR = { pending: '#9a6a00', confirmed: '#1c7a3d', completed: '#1f5fa8', cancelled: '#777777' };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const pad2 = (n) => String(n).padStart(2, '0');
  function stamp(d) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + ((d.getHours() % 12) || 12) + ':' + pad2(d.getMinutes()) + ' ' + (d.getHours() >= 12 ? 'PM' : 'AM'); }
  function money(cents) { return 'PHP ' + (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function niceTime(t) { const m = /^(\d{1,2}):(\d{2})/.exec(t); if (!m) return t; const h = +m[1]; return ((h % 12) || 12) + ':' + m[2] + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function niceCreated(v) { const d = new Date(v); return v && !isNaN(d) && /\d{4}-\d{2}-\d{2}T/.test(v) ? stamp(d) : v; }

  function fromCsv(csvText, opts) {
    opts = opts || {};
    const when = opts.generated || new Date();
    const rows = parseCsv(csvText);
    const head = (rows[0] || []).map((h) => h.trim());
    const data = rows.slice(1).map((r) => r.map(unguard));
    const idx = (name) => head.indexOf(name);

    /* Figures for the summary. Money is added in whole centavos so the total is exact. */
    const iStatus = idx('Status'), iFinal = idx('Final amount');
    const counts = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    let cents = 0;
    data.forEach((r) => {
      const st = (r[iStatus] || '').toLowerCase();
      if (st in counts) counts[st]++;
      if (st === 'completed' && r[iFinal] !== '' && r[iFinal] != null && isFinite(Number(r[iFinal]))) cents += Math.round(Number(r[iFinal]) * 100);
    });

    /* Cell text, formatted the same way the admin screens show it */
    const fmt = (name, v) => {
      v = v == null ? '' : v;
      if (name === 'Time') return niceTime(v);
      if (name === 'Status') return v ? v.charAt(0).toUpperCase() + v.slice(1) : v;
      if (name === 'Final amount') return v !== '' && isFinite(Number(v)) ? money(Math.round(Number(v) * 100)) : v;
      if (name === 'Created') return niceCreated(v);
      return v;
    };

    /* Column widths, scaled to fill the page */
    const avail = PW - M * 2;
    const raw = head.map((h) => COLS[h] || 60), sum = raw.reduce((a, b) => a + b, 0);
    const widths = raw.map((w) => (w / sum) * avail);
    const xs = []; widths.reduce((x, w) => { xs.push(x); return x + w; }, M);

    const pages = []; let pg = null, y = 0;
    const SIZE = 7, LEAD = 9, PAD = 4, HEAD_H = 17, BOTTOM = PH - M - 12;
    const newPage = (first) => {
      pg = new Page(); pages.push(pg);
      if (first) return;
      y = M;
      drawHead();
    };
    const drawHead = () => {
      pg.rect(M, y, avail, HEAD_H, '#1c1c1f');
      head.forEach((h, i) => pg.text(xs[i] + PAD, y + 11.2, clean(h), SIZE, true, '#ffffff'));
      y += HEAD_H;
    };

    /* First page: title and summary */
    newPage(true);
    pg.rect(M, M, 26, 2.5, '#d3202a');
    pg.text(M, M + 16, 'SENIOR MASTER CAROWASH', 8, true, '#d3202a');
    pg.text(M, M + 42, 'Bookings Report', 21, true, '#111114');
    pg.text(M, M + 58, 'Generated ' + stamp(when) + '  |  ' + data.length + ' booking' + (data.length === 1 ? '' : 's') + ', sorted by date and time', 8.5, false, '#666670');
    const stats = [['Total bookings', String(data.length)], ['Pending', String(counts.pending)], ['Confirmed', String(counts.confirmed)], ['Completed', String(counts.completed)], ['Cancelled', String(counts.cancelled)], ['Earnings (completed)', money(cents)]];
    const gap = 8, bw = (avail - gap * (stats.length - 1)) / stats.length, by = M + 72, bh = 40;
    stats.forEach((s, i) => {
      const x = M + i * (bw + gap);
      pg.rect(x, by, bw, bh, '#f3f3f5');
      pg.text(x + 8, by + 14, clean(s[0]), 7, false, '#666670');
      let fs = 14; while (fs > 8 && tw(clean(s[1]), true, fs) > bw - 16) fs -= 0.5;
      pg.text(x + 8, by + 32, clean(s[1]), fs, true, '#111114');
    });
    y = by + bh + 16;
    drawHead();

    if (!data.length) {
      pg.text(M + PAD, y + 16, 'No bookings yet.', 9, false, '#666670');
    }

    /* Rows */
    data.forEach((r, ri) => {
      const cells = head.map((h, i) => wrap(fmt(h, r[i]), h === 'Reference', SIZE, widths[i] - PAD * 2));
      const lines = Math.max.apply(null, cells.map((c) => c.length));
      const h = lines * LEAD + PAD * 2 - (LEAD - SIZE);
      if (y + h > BOTTOM) newPage(false);
      if (ri % 2 === 0) pg.rect(M, y, avail, h, '#f8f8fa');
      cells.forEach((c, i) => {
        const name = head[i], st = (r[iStatus] || '').toLowerCase();
        const color = name === 'Status' ? STATUS_COLOR[st] || '#1a1a1d' : name === 'Notes' || name === 'Created' ? '#55555e' : '#1a1a1d';
        c.forEach((ln, li) => pg.text(xs[i] + PAD, y + PAD + SIZE * 0.82 + li * LEAD, ln, SIZE, name === 'Reference' || name === 'Status', color));
      });
      pg.line(M, y + h, M + avail, y + h, '#e4e4e8', 0.4);
      y += h;
    });

    /* Footer with page numbers (needs the final page count) */
    pages.forEach((p, i) => {
      p.line(M, PH - M - 4, PW - M, PH - M - 4, '#e4e4e8', 0.5);
      p.text(M, PH - M + 6, 'Senior Master Carwash | Bookings Report | Libby Road, Bago Gallera, Puan, Davao City', 7, false, '#8a8a93');
      const t = 'Page ' + (i + 1) + ' of ' + pages.length;
      p.text(PW - M - tw(t, false, 7), PH - M + 6, t, 7, false, '#8a8a93');
    });

    const u = when.getUTCFullYear() + pad2(when.getUTCMonth() + 1) + pad2(when.getUTCDate()) + pad2(when.getUTCHours()) + pad2(when.getUTCMinutes()) + pad2(when.getUTCSeconds());
    return writePdf(pages, { title: 'Senior Master Carwash - Bookings Report', date: 'D:' + u + 'Z' });
  }

  const api = { fromCsv, parseCsv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SMC_PDF = api;
})(typeof window !== 'undefined' ? window : globalThis);
