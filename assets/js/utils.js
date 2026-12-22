/* AO Desk — utilities: dates, money, formatting, files */
(function () {
  const AO = window.AO;
  const U = {};

  U.uid = function (prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  U.esc = function (value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  U.attr = function (value) { return U.esc(value); };

  U.todayISO = function () {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  U.nowISO = function () { return new Date().toISOString(); };

  U.parseDate = function (value) {
    if (!value) return null;
    if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
    const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
      return isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  };

  U.toISO = function (d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  U.addDays = function (iso, days) {
    const d = U.parseDate(iso) || U.parseDate(U.todayISO());
    d.setDate(d.getDate() + Number(days || 0));
    return U.toISO(d);
  };

  U.addMonths = function (iso, months) {
    const d = U.parseDate(iso) || U.parseDate(U.todayISO());
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + Number(months || 0));
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, lastDay));
    return U.toISO(d);
  };

  U.addYears = function (iso, years) { return U.addMonths(iso, Number(years || 0) * 12); };

  /* Whole calendar days from a to b (b - a). */
  U.diffDays = function (a, b) {
    const da = U.parseDate(a), db = U.parseDate(b);
    if (!da || !db) return null;
    const utcA = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
    const utcB = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
    return Math.round((utcB - utcA) / 86400000);
  };

  U.daysFromToday = function (iso) { return U.diffDays(U.todayISO(), iso); };

  /* Fractional years between two dates (used for service length estimates). */
  U.yearsBetween = function (start, end) {
    const days = U.diffDays(start, end);
    return days === null ? 0 : days / 365.2425;
  };

  U.fmtDate = function (iso, opts) {
    const d = U.parseDate(iso);
    if (!d) return '—';
    const o = Object.assign({ month: 'short', day: 'numeric', year: 'numeric' }, opts || {});
    return d.toLocaleDateString('en-PH', o);
  };

  U.fmtDateShort = function (iso) { return U.fmtDate(iso, { month: 'short', day: 'numeric' }); };
  U.fmtDateLong = function (iso) { return U.fmtDate(iso, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); };
  U.fmtDateNoYear = function (iso) { return U.fmtDate(iso, { month: 'long', day: 'numeric' }); };
  U.fmtWeekday = function (iso) { return U.fmtDate(iso, { weekday: 'long' }); };

  U.monthLabel = function (ym, short) {
    const d = U.parseDate(String(ym || '') + '-01');
    if (!d) return '—';
    return d.toLocaleDateString('en-PH', { month: short ? 'short' : 'long', year: 'numeric' });
  };

  U.currentMonth = function () { return U.todayISO().slice(0, 7); };
  U.currentYear = function () { return new Date().getFullYear(); };

  U.peso = function (n) {
    const v = Number(n || 0);
    return '₱' + v.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  U.pesoCompact = function (n) {
    const v = Number(n || 0);
    const abs = Math.abs(v);
    if (abs >= 1000000) return '₱' + (v / 1000000).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + 'M';
    if (abs >= 100000) return '₱' + Math.round(v).toLocaleString('en-PH');
    return U.peso(v);
  };

  U.num = function (value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
  };

  U.int = function (value, fallback) {
    const n = parseInt(value, 10);
    return Number.isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
  };

  U.pct = function (part, total) {
    if (!total) return 0;
    return Math.round((Number(part) / Number(total)) * 100);
  };

  U.clamp = function (n, min, max) { return Math.max(min, Math.min(max, n)); };

  U.sum = function (list, fn) {
    return (list || []).reduce(function (acc, item) { return acc + Number(fn ? fn(item) : item || 0); }, 0);
  };

  U.truncate = function (text, len) {
    const s = String(text || '');
    return s.length > len ? s.slice(0, Math.max(0, len - 1)).trimEnd() + '…' : s;
  };

  U.lowerFirst = function (text) {
    const s = String(text || '');
    return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  };

  U.initials = function (name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  U.firstName = function (name) {
    const s = String(name || '').trim();
    if (!s) return '';
    return s.split(/\s+/)[0];
  };

  U.plural = function (n, singular, plural) {
    return Number(n) === 1 ? singular : (plural || singular + 's');
  };

  U.relativeDay = function (iso) {
    const n = U.daysFromToday(iso);
    if (n === null) return '';
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
    if (n < 0) return 'Overdue by ' + Math.abs(n) + ' ' + U.plural(Math.abs(n), 'day');
    return 'In ' + n + ' days';
  };

  U.greeting = function () {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  U.calendarDays = function (start, end) {
    const n = U.diffDays(start, end);
    return n === null ? 0 : n + 1;
  };

  U.workingDays = function (start, end) {
    const s = U.parseDate(start), e = U.parseDate(end);
    if (!s || !e || e < s) return 0;
    let count = 0;
    const cur = new Date(s.getFullYear(), s.getMonth(), s.getDate(), 12);
    let guard = 0;
    while (cur <= e && guard < 3660) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) count++;
      cur.setDate(cur.getDate() + 1);
      guard++;
    }
    return count;
  };

  U.csvCell = function (value) {
    const s = value === null || value === undefined ? '' : String(value);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };

  U.makeCSV = function (headers, rows) {
    const lines = [headers.map(U.csvCell).join(',')];
    (rows || []).forEach(function (row) { lines.push(row.map(U.csvCell).join(',')); });
    return '\uFEFF' + lines.join('\r\n');
  };

  U.downloadBlob = function (filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      a.remove();
    }, 800);
  };

  U.exportCSV = function (filename, headers, rows) {
    const blob = new Blob([U.makeCSV(headers, rows)], { type: 'text/csv;charset=utf-8;' });
    U.downloadBlob(filename, blob);
  };

  U.safeFile = function (text) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'ao-desk';
  };

  U.matches = function (haystack, needle) {
    const q = String(needle || '').trim().toLowerCase();
    if (!q) return true;
    return String(haystack || '').toLowerCase().indexOf(q) !== -1;
  };

  U.byName = function (a, b) { return String(a || '').localeCompare(String(b || ''), 'en', { sensitivity: 'base' }); };

  U.sortBy = function (list, keyFn, dir) {
    const mul = dir === 'desc' ? -1 : 1;
    return (list || []).slice().sort(function (a, b) {
      const av = keyFn(a), bv = keyFn(b);
      if (av === bv) return 0;
      if (av === null || av === undefined || av === '') return 1;
      if (bv === null || bv === undefined || bv === '') return -1;
      return av > bv ? mul : -mul;
    });
  };

  AO.Utils = U;
})();
