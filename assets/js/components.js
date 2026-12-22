/* AO Desk — reusable UI fragments */
(function () {
  const AO = window.AO;
  const U = AO.Utils;

  const TONES = {
    'For Consolidation': 'amber',
    'For Signature': 'blue',
    'Submitted': 'green',
    'Draft': 'gray',
    'Filed': 'blue',
    'For Action': 'amber',
    'Approved': 'green',
    'Disapproved': 'red',
    'Cancelled': 'gray',
    'For Computation': 'blue',
    'For Filing': 'amber',
    'Completed': 'green',
    'On Hold': 'slate',
    'Pending': 'slate',
    'In Process': 'blue',
    'For Follow-up': 'amber',
    'Planned': 'slate',
    'PR Prepared': 'blue',
    'Canvassing': 'amber',
    'PO / Contract': 'violet',
    'Delivered': 'gold',
    'Inspected': 'blue',
    'Good': 'green',
    'For Repair': 'amber',
    'Unserviceable': 'red',
    'For Disposal': 'slate',
    'Obligated': 'slate',
    'Disbursed': 'amber',
    'Liquidated': 'violet',
    'Open': 'blue',
    'Done': 'green',
    'Overdue': 'red',
    'Due soon': 'amber',
    'Upcoming': 'slate',
    'In stock': 'green',
    'Low stock': 'amber',
    'Out of stock': 'red',
    'Complete': 'green',
    'Missing': 'red',
    'N/A': 'gray'
  };

  const AVATAR_TONES = ['navy', 'blue', 'green', 'gold', 'violet', 'red', 'teal'];

  const UI = {};

  UI.toneFor = function (status) {
    return TONES[status] || 'slate';
  };

  UI.badge = function (text, tone) {
    const t = tone || UI.toneFor(text);
    return '<span class="badge badge--' + t + '">' + U.esc(text) + '</span>';
  };

  UI.status = function (status) {
    return UI.badge(status || '—', UI.toneFor(status));
  };

  UI.avatar = function (name, opts) {
    const s = String(name || '');
    let hash = 0;
    for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
    const tone = AVATAR_TONES[hash % AVATAR_TONES.length];
    const cls = 'avatar avatar--' + tone + (opts && opts.small ? ' avatar--sm' : '') + (opts && opts.large ? ' avatar--lg' : '');
    return '<span class="' + cls + '" aria-hidden="true">' + U.esc(U.initials(name || '?')) + '</span>';
  };

  UI.progress = function (pct, tone) {
    const p = U.clamp(Math.round(U.num(pct)), 0, 100);
    return '<div class="progress progress--' + (tone || 'blue') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><span style="width:' + p + '%"></span></div>';
  };

  UI.empty = function (opts) {
    const o = opts || {};
    return '<div class="empty">' +
      '<div class="empty-icon">' + AO.icon(o.icon || 'folder', 26) + '</div>' +
      '<div class="empty-title">' + U.esc(o.title || 'Nothing here yet') + '</div>' +
      (o.text ? '<p class="empty-text">' + U.esc(o.text) + '</p>' : '') +
      (o.action ? '<div class="empty-action">' + o.action + '</div>' : '') +
      '</div>';
  };

  UI.optionList = function (values, selected) {
    return (values || []).map(function (v) {
      const value = typeof v === 'string' ? v : v.value;
      const label = typeof v === 'string' ? v : v.label;
      return '<option value="' + U.esc(value) + '"' + (String(value) === String(selected === undefined || selected === null ? '' : selected) ? ' selected' : '') + '>' + U.esc(label) + '</option>';
    }).join('');
  };

  UI.priority = function (p) {
    const tone = p === 'High' ? 'red' : p === 'Medium' ? 'amber' : 'slate';
    return '<span class="priority priority--' + tone + '"><span class="priority-dot"></span>' + U.esc(p || 'Low') + '</span>';
  };

  UI.dueLabel = function (iso, opts) {
    if (!iso) return '<span class="muted">No due date</span>';
    const n = U.daysFromToday(iso);
    if (opts && opts.done) return '<span class="muted">' + U.esc(U.fmtDate(iso)) + '</span>';
    if (n === null) return '<span class="muted">—</span>';
    if (n < 0) return '<span class="due due--red">' + U.esc(U.fmtDateShort(iso)) + ' · ' + Math.abs(n) + 'd overdue</span>';
    if (n === 0) return '<span class="due due--amber">Today</span>';
    if (n <= 7) return '<span class="due due--amber">' + U.esc(U.fmtDateShort(iso)) + ' · in ' + n + 'd</span>';
    return '<span class="due due--slate">' + U.esc(U.fmtDate(iso)) + '</span>';
  };

  UI.filterSearch = function (id, key, placeholder, value) {
    return '<div class="filter-search">' +
      '<span class="filter-search-icon">' + AO.icon('search', 17) + '</span>' +
      '<input id="' + id + '" class="input" type="search" autocomplete="off" data-filter-key="' + key + '" placeholder="' + U.esc(placeholder || 'Search…') + '" value="' + U.esc(value || '') + '" aria-label="' + U.esc(placeholder || 'Search') + '">' +
      '</div>';
  };

  UI.filterSelect = function (id, key, options, value, ariaLabel) {
    return '<select id="' + id + '" class="select filter-select" data-filter-key="' + key + '" aria-label="' + U.esc(ariaLabel || 'Filter') + '">' + UI.optionList(options, value) + '</select>';
  };

  UI.fieldLabel = function (label) {
    return '<label class="field-label" for="' + U.esc(label.name) + '">' + U.esc(label.label) + (label.required ? ' <em>*</em>' : '') + '</label>';
  };

  UI.pageHead = function (o) {
    return '<header class="page-head">' +
      '<div class="page-head-text">' +
        '<div class="eyebrow">' + U.esc(o.eyebrow || '') + '</div>' +
        '<h1 class="page-title">' + U.esc(o.title || '') + '</h1>' +
        (o.subtitle ? '<p class="page-sub">' + U.esc(o.subtitle) + '</p>' : '') +
      '</div>' +
      (o.actions ? '<div class="page-actions">' + o.actions + '</div>' : '') +
    '</header>';
  };

  UI.summaryStrip = function (items) {
    return '<section class="summary-strip" aria-label="Summary">' + (items || []).map(function (it) {
      return '<div class="summary-item' + (it.tone ? ' summary-item--' + it.tone : '') + '">' +
        '<span class="summary-label">' + U.esc(it.label) + '</span>' +
        '<strong class="summary-value">' + U.esc(it.value) + '</strong>' +
        (it.sub ? '<span class="summary-sub">' + U.esc(it.sub) + '</span>' : '') +
      '</div>';
    }).join('') + '</section>';
  };

  UI.rowBtn = function (action, id, icon, label, cls) {
    return '<button class="btn-icon ' + (cls || '') + '" data-action="' + action + '" data-id="' + U.esc(id) + '" title="' + U.esc(label) + '" aria-label="' + U.esc(label) + '">' + AO.icon(icon, 16) + '</button>';
  };

  AO.UI = UI;
})();
