/* AO Desk — application shell, routing, overlays, and core actions */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const I = AO.Insights;
  const UI = AO.UI;

  function S() { return AO.Store.state; }
  function esc(v) { return U.esc(v); }
  function $(id) { return document.getElementById(id); }

  AO.actions = AO.actions || {};
  AO.ui = Object.assign({
    filters: {},
    showAllAttention: false,
    benefitTab: 'planners',
    planners: null,
    quickAddOpen: false
  }, AO.ui || {});
  AO.canInstall = false;

  const app = {};
  AO.app = app;

  /* =========================================================
     Routes & navigation
     ========================================================= */

  const ROUTES = [
    { path: 'dashboard', view: 'dashboard', label: 'Dashboard', navLabel: 'Dashboard', group: 'Overview', icon: 'grid', keywords: 'home overview start kpi attention' },
    { path: 'personnel/files', view: 'personnelFiles', label: '201 Files', group: 'Personnel Administration', icon: 'folderCheck', keywords: 'employees personnel records checklist pds saln' },
    { path: 'personnel/dtr', view: 'personnelDtr', label: 'DTR', navLabel: 'DTR', group: 'Personnel Administration', icon: 'clock', keywords: 'daily time record attendance tardiness undertime consolidation' },
    { path: 'personnel/leave', view: 'personnelLeave', label: 'Leave Tracker', navLabel: 'Leave', group: 'Personnel Administration', icon: 'userCheck', keywords: 'vacation sick maternity paternity solo parent leave applications' },
    { path: 'personnel/benefits', view: 'personnelBenefits', label: 'Benefits & Retirements', navLabel: 'Benefits', group: 'Personnel Administration', icon: 'heart', keywords: 'maternity step increment retirement gsis planner calculator benefit cases' },
    { path: 'personnel/agencies', view: 'personnelAgencies', label: 'Agency Liaison', group: 'Personnel Administration', icon: 'building', keywords: 'gsis philhealth pag-ibig agency requests follow up' },
    { path: 'property/procurement', view: 'propertyProcurement', label: 'Procurement Pipeline', navLabel: 'Procurement', group: 'Property & Supply', icon: 'truck', keywords: 'pr po sip app canvassing supplier purchase delivery inspection' },
    { path: 'property/inventory', view: 'propertyInventory', label: 'Inventory', group: 'Property & Supply', icon: 'package', keywords: 'stock supplies equipment reorder stock in' },
    { path: 'property/issuances', view: 'propertyIssuances', label: 'Issuances', group: 'Property & Supply', icon: 'arrowUpFromLine', keywords: 'ics par ris issue supplies equipment' },
    { path: 'finance/mooe', view: 'financeMooe', label: 'MOOE & Disbursements', navLabel: 'MOOE & Disbursements', group: 'Financial Management', icon: 'coins', keywords: 'budget utilization disbursement dv cash obligation' },
    { path: 'finance/liquidation', view: 'financeLiquidation', label: 'Liquidation Queue', navLabel: 'Liquidation Queue', group: 'Financial Management', icon: 'receipt', keywords: 'liquidation overdue due soon receipts' },
    { path: 'finance/submissions', view: 'financeSubmissions', label: 'SDO Submissions', navLabel: 'SDO Submissions', group: 'Financial Management', icon: 'send', keywords: 'sdo reports mrd rci submission tracking' },
    { path: 'finance/budget', view: 'financeBudget', label: 'Budget Allotments', navLabel: 'Budget Allotments', group: 'Financial Management', icon: 'wallet', keywords: 'mooe allotment categories fiscal year' },
    { path: 'tasks', view: 'tasks', label: 'Tasks & Deadlines', navLabel: 'Tasks & Deadlines', group: 'Workspace', icon: 'checklist', keywords: 'to do deadlines reminders follow up' },
    { path: 'reports', view: 'reports', label: 'AO Situation Report', navLabel: 'Situation Report', group: 'Workspace', icon: 'report', keywords: 'print printable report summary situation' },
    { path: 'settings', view: 'settings', label: 'Settings & Workspace', navLabel: 'Settings', group: 'Workspace', icon: 'settings', keywords: 'backup import export sample erase install about profile' }
  ];

  const ROUTE_MAP = {};
  ROUTES.forEach(function (r) {
    r.route = '#/' + r.path;
    r.crumb = r.group === 'Overview' ? 'Overview' : r.group;
    ROUTE_MAP[r.path] = r;
  });

  const REDIRECTS = {
    '': '#/dashboard',
    'personnel': '#/personnel/files',
    'property': '#/property/procurement',
    'finance': '#/finance/mooe'
  };

  function currentRoute() { return AO.ui.route || ROUTE_MAP.dashboard; }

  function parseHash() {
    const raw = String(window.location.hash || '').replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '');
    return raw;
  }

  /* =========================================================
     Quick-add menu definitions
     ========================================================= */

  const QUICK_ACTIONS = [
    { group: 'Personnel', items: [
      { action: 'employee-new', icon: 'users', label: 'Add employee' },
      { action: 'dtr-new', icon: 'clock', label: 'Add DTR record' },
      { action: 'leave-new', icon: 'userCheck', label: 'Record leave' },
      { action: 'benefit-new', icon: 'heart', label: 'Add benefit case' },
      { action: 'agency-new', icon: 'building', label: 'Log agency request' }
    ] },
    { group: 'Property & Supply', items: [
      { action: 'procurement-new', icon: 'truck', label: 'Add procurement' },
      { action: 'inventory-new', icon: 'package', label: 'Add inventory item' },
      { action: 'issuance-new', icon: 'arrowUpFromLine', label: 'Record issuance' }
    ] },
    { group: 'Finance', items: [
      { action: 'disbursement-new', icon: 'receipt', label: 'Record disbursement' },
      { action: 'budget-new', icon: 'wallet', label: 'Add budget allotment' },
      { action: 'submission-new', icon: 'send', label: 'Add SDO submission' }
    ] },
    { group: 'Workspace', items: [
      { action: 'task-new', icon: 'checklist', label: 'Add task' }
    ] }
  ];

  const IS_MAC = /Mac|iPhone|iPad|iPod/.test((navigator.platform || '') + ' ' + (navigator.userAgent || ''));
  const MOD_KEY = IS_MAC ? '⌘' : 'Ctrl';

  function liqOverdueCount() {
    return I.liquidationQueue().filter(function (d) { return d.overdue; }).length;
  }

  function sideBadgeFor(path) {
    const nav = I.navBadges();
    if (path === 'personnel/leave' && nav.personnel) return { n: nav.personnel, tone: 'amber', title: nav.personnel + ' leave ' + U.plural(nav.personnel, 'application') + ' awaiting action' };
    if (path === 'property/inventory' && nav.property) return { n: nav.property, tone: 'amber', title: nav.property + ' ' + U.plural(nav.property, 'item') + ' at or below reorder point' };
    if (path === 'finance/liquidation') {
      const n = liqOverdueCount();
      if (n) return { n: n, tone: 'red', title: n + ' ' + U.plural(n, 'liquidation') + ' overdue' };
    }
    if (path === 'finance/submissions') {
      const n = I.submissionSummary().overdue;
      if (n) return { n: n, tone: 'red', title: n + ' SDO ' + U.plural(n, 'submission') + ' overdue' };
    }
    if (path === 'tasks' && nav.tasks) return { n: nav.tasks, tone: 'red', title: nav.tasks + ' overdue ' + U.plural(nav.tasks, 'task') };
    return null;
  }

  /* =========================================================
     Chrome: sidebar, topbar, footer
     ========================================================= */

  function sidebarHTML() {
    const m = S().meta;
    const r = currentRoute();
    let nav = '';
    let lastGroup = null;
    ROUTES.forEach(function (item) {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        nav += '<div class="side-group-label">' + esc(item.group) + '</div>';
      }
      const active = item.path === r.path;
      const badge = sideBadgeFor(item.path);
      nav += '<a class="side-link' + (active ? ' is-active' : '') + '" href="' + item.route + '"' + (active ? ' aria-current="page"' : '') + '>' +
        '<span class="side-link-icon">' + AO.icon(item.icon, 18) + '</span>' +
        '<span class="side-link-text">' + esc(item.navLabel || item.label) + '</span>' +
        (badge ? '<span class="nav-badge nav-badge--' + badge.tone + '" title="' + esc(badge.title) + '" aria-label="' + esc(badge.title) + '">' + badge.n + '</span>' : '') +
      '</a>';
    });

    const subline = [m.schoolYear, m.division].filter(Boolean).join(' · ');
    return '<div class="side-brand">' +
        '<a class="brand" href="#/dashboard" aria-label="AO Desk dashboard">' +
          '<span class="brand-mark"><img src="assets/icons/icon.svg" alt="" width="36" height="36"></span>' +
          '<span class="brand-text"><strong>AO Desk</strong><small>Administrative Officer</small></span>' +
        '</a>' +
      '</div>' +
      '<div class="side-org">' +
        '<span class="side-org-label">Workspace</span>' +
        '<strong class="side-org-name">' + esc(m.schoolName || 'Your workspace') + '</strong>' +
        (subline ? '<span class="side-org-sub">' + esc(subline) + '</span>' : '<span class="side-org-sub">Local-first · private</span>') +
        (m.isSample ? '<span class="side-sample"><span class="side-sample-dot"></span>Sample data</span>' : '') +
      '</div>' +
      '<nav class="side-nav" aria-label="Primary navigation">' + nav + '</nav>' +
      '<div class="side-foot">' +
        (AO.canInstall ? '<button type="button" class="side-install" data-action="install-app">' + AO.icon('install', 16) + '<span>Install AO Desk</span></button>' : '') +
        '<div class="side-foot-row"><span>v' + esc(AO.version) + '</span><span class="side-foot-sep">·</span><span>Local &amp; private</span></div>' +
      '</div>';
  }

  function quickMenuHTML() {
    return QUICK_ACTIONS.map(function (grp) {
      return '<div class="quick-group"><div class="quick-group-label">' + esc(grp.group) + '</div>' + grp.items.map(function (it) {
        return '<button type="button" class="quick-item" role="menuitem" data-action="' + it.action + '">' +
          '<span class="quick-item-icon">' + AO.icon(it.icon, 16) + '</span><span>' + esc(it.label) + '</span>' +
        '</button>';
      }).join('') + '</div>';
    }).join('');
  }

  function topbarHTML() {
    const r = currentRoute();
    const offline = AO.ui.offline;
    return '<button type="button" class="icon-btn topbar-menu" data-action="toggle-sidebar" aria-label="Open navigation" aria-controls="sidebar">' + AO.icon('menu', 21) + '</button>' +
      '<nav class="crumbs" aria-label="Breadcrumb">' +
        '<a class="crumb-home" href="#/dashboard">AO Desk</a>' +
        '<span class="crumb-sep" aria-hidden="true">' + AO.icon('chevronRight', 13) + '</span>' +
        (r.group !== 'Overview' ? '<span class="crumb-group">' + esc(r.group) + '</span><span class="crumb-sep" aria-hidden="true">' + AO.icon('chevronRight', 13) + '</span>' : '<span class="crumb-group">Overview</span><span class="crumb-sep" aria-hidden="true">' + AO.icon('chevronRight', 13) + '</span>') +
        '<span class="crumb-current" aria-current="page">' + esc(r.label) + '</span>' +
      '</nav>' +
      '<div class="topbar-actions">' +
        (offline ? '<span class="offline-pill" title="No internet connection — AO Desk keeps working.">' + AO.icon('wifiOff', 14) + '<span>Offline</span></span>' : '') +
        '<button type="button" class="topbar-search" data-action="open-command" aria-label="Search or jump to a page or action" title="Search or jump to — ' + MOD_KEY + ' + K">' +
          AO.icon('search', 17) +
          '<span class="topbar-search-text">Search or jump to…</span>' +
          '<kbd class="topbar-kbd">' + MOD_KEY + ' K</kbd>' +
        '</button>' +
        '<div class="quick-add">' +
          '<button type="button" class="btn btn-primary btn-sm quick-add-btn" data-action="toggle-quick-add" aria-haspopup="menu" aria-expanded="' + (AO.ui.quickAddOpen ? 'true' : 'false') + '">' +
            AO.icon('plus', 16) + '<span class="quick-add-label">Quick add</span>' + AO.icon('chevronDown', 14) +
          '</button>' +
          (AO.ui.quickAddOpen ? '<div class="quick-menu" role="menu" aria-label="Quick add">' + quickMenuHTML() + '</div>' : '') +
        '</div>' +
        (AO.canInstall ? '<button type="button" class="icon-btn topbar-install" data-action="install-app" title="Install AO Desk" aria-label="Install AO Desk">' + AO.icon('install', 19) + '</button>' : '') +
      '</div>';
  }

  function renderChrome() {
    const sb = $('sidebar');
    const tb = $('topbar');
    const fv = $('footer-version');
    if (sb) sb.innerHTML = sidebarHTML();
    if (tb) tb.innerHTML = topbarHTML();
    if (fv) fv.textContent = 'v' + AO.version;
  }

  /* =========================================================
     Overlay helpers
     ========================================================= */

  let modalState = null;
  let cmdState = null;

  function syncOverlay() {
    const open = Boolean(modalState || cmdState);
    document.body.classList.toggle('has-overlay', open);
    const appEl = $('app');
    if (appEl && 'inert' in appEl) {
      try { appEl.inert = open; } catch (err) { /* ignore */ }
    }
  }

  function isEditableTarget(el) {
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  /* =========================================================
     Modal dialogs
     ========================================================= */

  function modalMarkup(opts) {
    const isForm = opts.form !== false;
    const closable = opts.closable !== false;
    const size = opts.size || 'md';
    const title = opts.title || '';
    const closeBtn = closable ? '<button type="button" class="modal-x" data-action="modal-close" aria-label="Close dialog">' + AO.icon('x', 19) + '</button>' : '';
    const head = (title || opts.subtitle)
      ? '<header class="modal-head"><div class="modal-head-text">' +
          (title ? '<h2 class="modal-title" id="modal-title">' + esc(title) + '</h2>' : '') +
          (opts.subtitle ? '<p class="modal-sub" id="modal-subtitle">' + esc(opts.subtitle) + '</p>' : '') +
        '</div>' + closeBtn + '</header>'
      : (closeBtn ? '<div class="modal-head modal-head--bare">' + closeBtn + '</div>' : '');
    const errorBar = '<div class="form-error" id="modal-error" role="alert" hidden></div>';
    let inner;
    if (isForm) {
      const cancel = '<button type="button" class="btn btn-ghost" data-action="modal-cancel">' + esc(opts.cancelLabel || 'Cancel') + '</button>';
      const submitCls = opts.submitTone === 'danger' ? 'btn-danger' : 'btn-primary';
      const submit = '<button type="submit" class="btn ' + submitCls + '" id="modal-submit">' + esc(opts.submitLabel || 'Save') + '</button>';
      inner = '<form id="modal-form" class="modal-form" novalidate><div class="modal-body">' + (opts.body || '') + '</div><footer class="modal-foot">' + cancel + submit + '</footer></form>';
    } else {
      inner = '<div class="modal-body">' + (opts.body || '') + '</div>' + (opts.footerHtml ? '<footer class="modal-foot">' + opts.footerHtml + '</footer>' : '');
    }
    return '<div class="modal-layer" data-modal-layer>' +
      '<div class="modal-backdrop" data-action="modal-backdrop" aria-hidden="true"></div>' +
      '<div class="modal modal--' + esc(size) + '" role="dialog" aria-modal="true"' + (title ? ' aria-labelledby="modal-title"' : ' aria-label="' + esc(opts.ariaLabel || 'Dialog') + '"') + ' tabindex="-1">' +
        head + errorBar + inner +
      '</div>' +
    '</div>';
  }

  function removeModalLayer() {
    const root = $('modal-root');
    if (root) root.innerHTML = '';
  }

  function bindModalForm(form, opts) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!modalState || modalState.submitting) return;
      const fd = new FormData(form);
      let result;
      modalState.submitting = true;
      try {
        result = typeof opts.onSubmit === 'function' ? opts.onSubmit(fd, form) : undefined;
      } catch (err) {
        console.error('AO Desk form error:', err);
        modalState.submitting = false;
        app.formError('Something went wrong while saving. Your previous records are unchanged — please try again.');
        return;
      }
      modalState.submitting = false;
      if (result === false) return;
      if (modalState && modalState.form === form) closeModal({ submitted: true, restoreFocus: false });
    });
    if (typeof opts.onInput === 'function') {
      const handler = function (e) {
        if (!modalState || modalState.form !== form) return;
        try { opts.onInput(form, e); } catch (err) { console.error('AO Desk field handler error:', err); }
      };
      form.addEventListener('input', handler);
      form.addEventListener('change', handler);
    }
  }

  function focusFirstIn(layer, form) {
    const scope = form || layer;
    let target = scope.querySelector('[data-autofocus]') || scope.querySelector('[autofocus]');
    if (!target && form && form.elements) {
      for (let i = 0; i < form.elements.length; i++) {
        const el = form.elements[i];
        if (el.disabled || el.type === 'hidden' || el.type === 'button' || el.type === 'submit' || el.tagName === 'FIELDSET') continue;
        if (el.offsetParent === null) continue;
        target = el;
        break;
      }
    }
    if (!target) target = scope.querySelector('[data-autofocus]');
    if (!target) target = layer.querySelector('.modal');
    if (target && typeof target.focus === 'function') {
      try { target.focus({ preventScroll: true }); } catch (err) { try { target.focus(); } catch (e2) { /* ignore */ } }
    }
  }

  app.modal = function (opts) {
    opts = opts || {};
    if (cmdState) closeCommand(false);
    const previous = modalState;
    let lastFocus;
    if (previous) {
      lastFocus = previous.lastFocus;
      previous.onCancel = null; /* replacing a modal is not a cancel */
      removeModalLayer();
      modalState = null;
    } else {
      const active = document.activeElement;
      lastFocus = active && active !== document.body && !active.closest('#modal-root') ? active : null;
    }

    const root = $('modal-root');
    root.innerHTML = modalMarkup(opts);
    const layer = root.querySelector('[data-modal-layer]');
    const form = layer.querySelector('#modal-form');
    modalState = { opts: opts, layer: layer, form: form, lastFocus: lastFocus, submitting: false, kind: 'dialog' };

    if (form) bindModalForm(form, opts);
    syncOverlay();
    if (!opts.silent) {
      if (typeof opts.onMount === 'function') {
        try { opts.onMount(form || layer); } catch (err) { console.error('AO Desk mount error:', err); }
      }
      focusFirstIn(layer, form);
    } else if (typeof opts.onMount === 'function') {
      try { opts.onMount(form || layer); } catch (err) { console.error('AO Desk mount error:', err); }
    }
  };

  function closeModal(options) {
    const o = options || {};
    const st = modalState;
    if (!st) return;
    modalState = null;
    removeModalLayer();
    syncOverlay();
    if (!o.submitted && st.lastFocus && document.contains(st.lastFocus)) {
      try { st.lastFocus.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }

  function cancelModal() {
    const st = modalState;
    if (!st) return;
    if (st.opts.closable === false) return;
    const onCancel = typeof st.opts.onCancel === 'function' ? st.opts.onCancel : null;
    closeModal({ submitted: false });
    if (onCancel) {
      try { onCancel(); } catch (err) { console.error('AO Desk cancel handler error:', err); }
    }
  }

  app.closeModal = closeModal;

  app.confirm = function (opts) {
    opts = opts || {};
    if (cmdState) closeCommand(false);
    const previous = modalState;
    let lastFocus;
    if (previous) {
      lastFocus = previous.lastFocus;
      previous.onCancel = null;
      removeModalLayer();
      modalState = null;
    } else {
      const active = document.activeElement;
      lastFocus = active && active !== document.body && !active.closest('#modal-root') ? active : null;
    }
    const tone = opts.tone || 'primary';
    const icon = opts.icon || (tone === 'danger' ? 'alertTriangle' : 'info');
    const confirmCls = tone === 'danger' ? 'btn-danger' : (tone === 'success' ? 'btn-success' : 'btn-primary');
    const cancelLabel = opts.cancelLabel || 'Cancel';
    const html = '<div class="modal-layer" data-modal-layer>' +
      '<div class="modal-backdrop" data-action="modal-backdrop" aria-hidden="true"></div>' +
      '<div class="modal modal--sm modal--confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg" tabindex="-1">' +
        '<button type="button" class="modal-x" data-action="modal-cancel" aria-label="Close dialog">' + AO.icon('x', 18) + '</button>' +
        '<div class="confirm-body">' +
          '<span class="confirm-icon confirm-icon--' + esc(tone) + '">' + AO.icon(icon, 22) + '</span>' +
          '<div class="confirm-text">' +
            '<h2 class="modal-title" id="confirm-title">' + esc(opts.title || 'Are you sure?') + '</h2>' +
            '<p class="confirm-msg" id="confirm-msg">' + esc(opts.message || '') + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="confirm-foot">' +
          '<button type="button" class="btn btn-ghost" data-action="modal-cancel" id="confirm-cancel">' + esc(cancelLabel) + '</button>' +
          '<button type="button" class="btn ' + confirmCls + '" data-action="modal-confirm" id="confirm-ok">' + esc(opts.confirmLabel || 'Confirm') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    const root = $('modal-root');
    root.innerHTML = html;
    const layer = root.querySelector('[data-modal-layer]');
    modalState = { opts: opts, layer: layer, form: null, lastFocus: lastFocus, submitting: false, kind: 'confirm' };
    syncOverlay();
    const danger = tone === 'danger';
    const focusTarget = layer.querySelector(danger ? '#confirm-cancel' : '#confirm-ok');
    if (focusTarget) { try { focusTarget.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  };

  app.formError = function (message, field) {
    if (!modalState) {
      app.toast(message || 'Please check the form.', 'error');
      return;
    }
    const layer = modalState.layer;
    const box = layer.querySelector('#modal-error');
    if (box) {
      box.innerHTML = AO.icon('alertCircle', 17) + '<span></span>';
      box.querySelector('span').textContent = message || 'Please check the form.';
      box.hidden = false;
    }
    const form = modalState.form;
    if (form) {
      form.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
      form.querySelectorAll('[aria-invalid="true"]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
      if (field && form.elements && form.elements[field]) {
        const control = form.elements[field];
        const wrap = (control.closest && control.closest('.field')) || control;
        if (wrap.classList) wrap.classList.add('is-invalid');
        if (control.setAttribute) control.setAttribute('aria-invalid', 'true');
        try {
          control.focus({ preventScroll: true });
          if (control.scrollIntoView) control.scrollIntoView({ block: 'center', behavior: 'smooth' });
          if (control.tagName === 'INPUT' && control.type !== 'date' && control.type !== 'number' && control.type !== 'checkbox') control.select();
        } catch (err) { /* ignore */ }
      }
    }
  };

  /* =========================================================
     Toasts
     ========================================================= */

  app.toast = function (message, tone) {
    const root = $('toast-root');
    if (!root) return;
    const t = tone || 'success';
    const iconName = t === 'error' || t === 'danger' ? 'alertCircle' : t === 'success' ? 'checkCircle' : t === 'warning' ? 'alertTriangle' : 'info';
    const el = document.createElement('div');
    el.className = 'toast toast--' + t;
    el.setAttribute('role', t === 'error' || t === 'danger' ? 'alert' : 'status');
    el.innerHTML = '<span class="toast-icon">' + AO.icon(iconName, 18) + '</span><span class="toast-msg"></span><button type="button" class="toast-x" aria-label="Dismiss notification">' + AO.icon('x', 15) + '</button>';
    el.querySelector('.toast-msg').textContent = message;
    const remove = function () {
      if (!el.parentNode) return;
      el.classList.add('is-leaving');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
    };
    el.querySelector('.toast-x').addEventListener('click', remove);
    while (root.children.length >= 3) root.removeChild(root.firstChild);
    root.appendChild(el);
    setTimeout(remove, t === 'error' || t === 'danger' ? 6500 : 4200);
  };

  /* =========================================================
     Command palette
     ========================================================= */

  function buildCommands() {
    const list = [];
    ROUTES.forEach(function (r) {
      list.push({
        group: 'Go to', label: r.navLabel || r.label, hint: r.group === 'Overview' ? 'Overview' : r.group,
        icon: r.icon, keywords: r.keywords,
        run: function () { app.go(r.route); }
      });
    });
    const openers = [
      ['employee-new', 'Add employee', 'Personnel · create a new personnel record', 'users'],
      ['dtr-new', 'Add DTR record', 'Personnel · monthly daily time record summary', 'clock'],
      ['leave-new', 'Record leave application', 'Personnel · auto-counts leave days', 'userCheck'],
      ['benefit-new', 'Add benefit case', 'Personnel · maternity, step increment, or retirement', 'heart'],
      ['agency-new', 'Log agency request', 'Personnel · GSIS, PhilHealth, or Pag-IBIG follow-up', 'building'],
      ['procurement-new', 'Add procurement', 'Property & Supply · SIP-aligned purchase pipeline', 'truck'],
      ['inventory-new', 'Add inventory item', 'Property & Supply · supplies or equipment on hand', 'package'],
      ['issuance-new', 'Record issuance', 'Property & Supply · ICS, PAR, or RIS', 'arrowUpFromLine'],
      ['disbursement-new', 'Record disbursement', 'Finance · track a DV through liquidation', 'receipt'],
      ['budget-new', 'Add budget allotment', 'Finance · MOOE allotment per category', 'wallet'],
      ['submission-new', 'Add SDO submission', 'Finance · report due to the Schools Division Office', 'send'],
      ['task-new', 'Add task', 'Workspace · deadline or reminder', 'checklist']
    ];
    openers.forEach(function (row) {
      list.push({
        group: 'Create', label: row[1], hint: row[2], icon: row[3], keywords: 'new add create record',
        run: function () {
          const handler = AO.actions[row[0]];
          if (typeof handler === 'function') {
            if (row[0] === 'benefit-new') { AO.ui.benefitTab = 'cases'; AO.Editors.openBenefit(null); }
            else handler({ dataset: {} });
          }
        }
      });
    });
    list.push({ group: 'Workspace', label: 'Print Situation Report', hint: 'Open the printable AO Situation Report', icon: 'printer', keywords: 'print report situation pdf', run: function () { app.go('#/reports'); } });
    list.push({ group: 'Workspace', label: 'Export backup', hint: 'Download all records as a JSON backup file', icon: 'download', keywords: 'backup export json save', run: function () { AO.actions['export-json'](); } });
    list.push({ group: 'Workspace', label: 'Import backup', hint: 'Restore records from an AO Desk backup file', icon: 'upload', keywords: 'backup import restore json', run: function () { AO.actions['import-json'](); } });
    list.push({ group: 'Workspace', label: 'Load sample workspace', hint: 'Explore AO Desk with a demo school', icon: 'sparkles', keywords: 'demo sample example data', run: function () { AO.actions['load-sample'](); } });
    list.push({ group: 'Workspace', label: 'Install app', hint: 'Install AO Desk on this device', icon: 'install', keywords: 'pwa offline install home screen', run: function () { AO.actions['install-app'](); } });
    return list;
  }

  function filterCommands(commands, query) {
    const tokens = String(query || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return commands.slice();
    return commands.filter(function (c) {
      const hay = (c.label + ' ' + c.hint + ' ' + c.group + ' ' + c.keywords).toLowerCase();
      return tokens.every(function (t) { return hay.indexOf(t) !== -1; });
    });
  }

  function cmdListHTML() {
    if (!cmdState) return '';
    const list = cmdState.filtered;
    if (!list.length) {
      return '<div class="cmd-empty">' + AO.icon('search', 22) + '<strong>No commands match “' + esc(cmdState.query) + '”</strong><span>Try “leave”, “disbursement”, “inventory”, or “backup”.</span></div>';
    }
    let html = '';
    let lastGroup = null;
    list.forEach(function (c, i) {
      if (c.group !== lastGroup) {
        lastGroup = c.group;
        html += '<div class="cmd-group-label">' + esc(c.group) + '</div>';
      }
      html += '<button type="button" class="cmd-item' + (i === cmdState.index ? ' is-active' : '') + '" id="cmd-item-' + i + '" role="option" aria-selected="' + (i === cmdState.index) + '" data-action="cmd-run" data-index="' + i + '">' +
        '<span class="cmd-item-icon">' + AO.icon(c.icon, 17) + '</span>' +
        '<span class="cmd-item-label">' + esc(c.label) + '</span>' +
        '<span class="cmd-item-hint">' + esc(c.hint) + '</span>' +
      '</button>';
    });
    return html;
  }

  function renderCmdList() {
    if (!cmdState) return;
    const listEl = cmdState.listEl;
    if (!listEl) return;
    listEl.innerHTML = cmdListHTML();
    const active = listEl.querySelector('.cmd-item.is-active');
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ block: 'nearest' }); } catch (err) { /* ignore */ }
    }
  }

  function setCmdActive(idx) {
    if (!cmdState) return;
    const n = cmdState.filtered.length;
    if (!n) { cmdState.index = 0; return; }
    cmdState.index = (idx + n) % n;
    const listEl = cmdState.listEl;
    if (!listEl) return;
    listEl.querySelectorAll('.cmd-item').forEach(function (el) {
      const on = Number(el.dataset.index) === cmdState.index;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const active = listEl.querySelector('.cmd-item.is-active');
    if (active && active.scrollIntoView) {
      try { active.scrollIntoView({ block: 'nearest' }); } catch (err) { /* ignore */ }
    }
  }

  function runCommand(index) {
    if (!cmdState) return;
    const cmd = cmdState.filtered[index];
    if (!cmd) return;
    closeCommand(false);
    try {
      cmd.run();
    } catch (err) {
      console.error('AO Desk command error:', err);
      app.toast('That action could not be completed.', 'error');
    }
  }

  function closeCommand(restoreFocus) {
    if (!cmdState) return;
    const prev = cmdState.previousFocus;
    const root = $('cmd-root');
    if (root) root.innerHTML = '';
    cmdState = null;
    syncOverlay();
    if (restoreFocus !== false && prev && document.contains(prev)) {
      try { prev.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }

  function openCommand() {
    if (modalState) return;
    if (cmdState) return;
    const previousFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    const root = $('cmd-root');
    root.innerHTML = '<div class="cmd-layer" data-cmd-layer>' +
      '<div class="cmd-backdrop" data-action="close-command" aria-hidden="true"></div>' +
      '<div class="cmd-panel" role="dialog" aria-modal="true" aria-label="Command palette">' +
        '<div class="cmd-input-row">' +
          '<span class="cmd-search-icon">' + AO.icon('search', 19) + '</span>' +
          '<input id="cmd-input" class="cmd-input" type="text" placeholder="Search pages and actions…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-autocomplete="list" aria-label="Search pages and actions">' +
          '<kbd class="cmd-esc">Esc</kbd>' +
        '</div>' +
        '<div class="cmd-list" id="cmd-list" role="listbox" aria-label="Commands"></div>' +
        '<div class="cmd-foot"><span><kbd>↑</kbd><kbd>↓</kbd> to navigate</span><span><kbd>Enter</kbd> to select</span><span><kbd>Esc</kbd> to close</span></div>' +
      '</div>' +
    '</div>';
    const layer = root.querySelector('[data-cmd-layer]');
    const input = root.querySelector('#cmd-input');
    const listEl = root.querySelector('#cmd-list');
    const commands = buildCommands();
    cmdState = { layer: layer, input: input, listEl: listEl, commands: commands, filtered: commands.slice(), index: 0, query: '', previousFocus: previousFocus };
    renderCmdList();
    syncOverlay();

    input.addEventListener('input', function () {
      if (!cmdState) return;
      cmdState.query = input.value;
      cmdState.filtered = filterCommands(cmdState.commands, input.value);
      cmdState.index = 0;
      renderCmdList();
    });
    input.addEventListener('keydown', function (e) {
      if (!cmdState) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setCmdActive(cmdState.index + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdActive(cmdState.index - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); runCommand(cmdState.index); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeCommand(true); }
      else if (e.key === 'Home' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setCmdActive(0); }
      else if (e.key === 'End' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setCmdActive(cmdState.filtered.length - 1); }
    });
    listEl.addEventListener('mousemove', function (e) {
      if (!cmdState) return;
      const item = e.target.closest ? e.target.closest('.cmd-item') : null;
      if (!item) return;
      const idx = Number(item.dataset.index);
      if (Number.isFinite(idx) && idx !== cmdState.index) setCmdActive(idx);
    });
    input.focus();
  }

  /* =========================================================
     View rendering & filters
     ========================================================= */

  let filterTimer = null;

  function renderView() {
    const viewEl = $('view');
    if (!viewEl) return;
    const r = currentRoute();
    const view = AO.views && AO.views[r.view];
    if (!view || typeof view.render !== 'function') {
      viewEl.innerHTML = errorPanel('This section is not available.', 'The view module for this page could not be found.');
      return;
    }
    try {
      viewEl.innerHTML = view.render();
    } catch (err) {
      console.error('AO Desk view render error (' + r.view + '):', err);
      viewEl.innerHTML = errorPanel('This section could not be displayed.', err && err.message ? String(err.message) : 'An unexpected error occurred while preparing this page.');
      return;
    }
    if (typeof view.mount === 'function') {
      try { view.mount(viewEl); } catch (err) { console.error('AO Desk view mount error (' + r.view + '):', err); }
    }
  }

  function errorPanel(title, detail) {
    return '<div class="view"><section class="card error-card"><div class="error-icon">' + AO.icon('alertTriangle', 26) + '</div>' +
      '<h1>' + esc(title) + '</h1><p>' + esc(detail) + '</p>' +
      '<p class="error-hint">Your records are safe. Try going back to the dashboard, or reload the page if this keeps happening.</p>' +
      '<div class="error-actions"><a class="btn btn-primary" href="#/dashboard">Go to Dashboard</a><button type="button" class="btn btn-outline" data-action="reload-app">Reload page</button></div>' +
      '</section></div>';
  }

  function handleFilterEvent(e) {
    const target = e.target;
    if (!target || !target.closest) return;
    const el = target.closest('[data-filter-key]');
    if (!el) return;
    const key = el.dataset.filterKey;
    if (!key) return;
    AO.ui.filters[key] = el.value;
    if (filterTimer) { clearTimeout(filterTimer); filterTimer = null; }
    const delay = el.tagName === 'SELECT' ? 0 : 170;
    filterTimer = setTimeout(function () {
      filterTimer = null;
      app.refresh({ preserveFocus: true, focusId: document.activeElement === el ? (el.id || null) : null });
    }, delay);
  }

  app.refresh = function (opts) {
    const o = opts || {};
    const active = document.activeElement;
    let focusId = o.focusId || null;
    if (o.preserveFocus !== false && !focusId && active && active.id && active !== document.body) focusId = active.id;
    let selStart = null, selEnd = null;
    if (focusId && active && active.id === focusId && typeof active.selectionStart === 'number') {
      try { selStart = active.selectionStart; selEnd = active.selectionEnd; } catch (err) { /* ignore */ }
    }
    const scrollX = window.scrollX || 0;
    const scrollY = window.scrollY || 0;

    renderChrome();
    renderView();

    if (o.preserveFocus !== false && focusId) {
      const el = document.getElementById(focusId);
      if (el && typeof el.focus === 'function') {
        try {
          el.focus({ preventScroll: true });
          if (selStart !== null && typeof el.setSelectionRange === 'function') {
            el.setSelectionRange(selStart, selEnd === null ? selStart : selEnd);
          }
        } catch (err) { /* ignore */ }
      }
    }
    window.scrollTo(scrollX, scrollY);
  };

  app.commit = function (message, tone) {
    const saved = AO.Store.save();
    if (modalState) closeModal({ submitted: true, restoreFocus: false });
    if (cmdState) closeCommand(false);
    if (filterTimer) { clearTimeout(filterTimer); filterTimer = null; }
    app.refresh({ preserveFocus: false });
    if (message) app.toast(message, tone || 'success');
    return saved;
  };

  /* =========================================================
     Routing
     ========================================================= */

  let routeToken = 0;

  function handleRoute() {
    routeToken++;
    const raw = parseHash();
    if (Object.prototype.hasOwnProperty.call(REDIRECTS, raw)) {
      const target = REDIRECTS[raw];
      try { window.history.replaceState(null, '', target); } catch (err) { window.location.hash = target; }
    }
    const path = parseHash();
    const route = ROUTE_MAP[path];
    closeSidebar();
    AO.ui.quickAddOpen = false;
    AO.ui.route = route || { path: path, view: null, label: 'Page not found', group: '', icon: 'alertCircle' };
    if (filterTimer) { clearTimeout(filterTimer); filterTimer = null; }

    renderChrome();
    if (route) {
      renderView();
      document.title = route.label + ' · AO Desk';
    } else {
      const viewEl = $('view');
      viewEl.innerHTML = '<div class="view"><section class="card error-card"><div class="error-icon">' + AO.icon('search', 26) + '</div>' +
        '<h1>Page not found</h1><p>We could not find “' + esc(path) + '”. It may have been moved, or the link may be incomplete.</p>' +
        '<div class="error-actions"><a class="btn btn-primary" href="#/dashboard">Go to Dashboard</a><button type="button" class="btn btn-outline" data-action="open-command">Search pages</button></div>' +
        '</section></div>';
      document.title = 'Page not found · AO Desk';
    }
    window.scrollTo(0, 0);
    const v = $('view');
    if (v && v.focus) { try { v.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
  }

  app.go = function (hash) {
    const next = hash || '#/dashboard';
    closeSidebar();
    AO.ui.quickAddOpen = false;
    if (window.location.hash === next) {
      if (filterTimer) { clearTimeout(filterTimer); filterTimer = null; }
      handleRoute();
    } else {
      window.location.hash = next;
    }
  };

  /* =========================================================
     Sidebar (mobile)
     ========================================================= */

  function closeSidebar() {
    const a = $('app');
    if (a) a.classList.remove('is-sidebar-open');
  }

  function toggleSidebar() {
    const a = $('app');
    if (!a) return;
    const open = !a.classList.contains('is-sidebar-open');
    a.classList.toggle('is-sidebar-open', open);
    const btn = document.querySelector('.topbar-menu');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  /* =========================================================
     Workspace reset helpers & onboarding
     ========================================================= */

  function resetUi() {
    AO.ui.filters = {};
    AO.ui.showAllAttention = false;
    AO.ui.benefitTab = 'planners';
    AO.ui.planners = null;
    AO.ui.quickAddOpen = false;
    if (filterTimer) { clearTimeout(filterTimer); filterTimer = null; }
  }

  function closeAllOverlays() {
    if (modalState) closeModal({ submitted: true, restoreFocus: false });
    if (cmdState) closeCommand(false);
  }

  function profileForBlank() {
    const m = S().meta;
    return {
      onboarded: true,
      isSample: false,
      createdAt: m.createdAt || U.nowISO(),
      schoolName: m.schoolName || '',
      schoolId: m.schoolId || '',
      division: m.division || '',
      district: m.district || '',
      aoName: m.aoName || '',
      aoTitle: m.aoTitle || 'Administrative Officer',
      schoolYear: m.schoolYear || '',
      liquidationDays: m.liquidationDays || 30
    };
  }

  function applySampleWorkspace() {
    resetUi();
    AO.Store.sample({ onboarded: true, isSample: true });
    AO.Store.save();
    if (modalState) closeModal({ submitted: true, restoreFocus: false });
    app.toast('Sample workspace loaded — explore freely, then start fresh when you are ready.', 'success');
    app.go('#/dashboard');
  }

  function applyBlankWorkspace(keepProfile, message) {
    resetUi();
    if (keepProfile) AO.Store.blank(profileForBlank());
    else AO.Store.blank({ onboarded: true });
    AO.Store.save();
    if (modalState) closeModal({ submitted: true, restoreFocus: false });
    app.toast(message || 'Blank workspace ready. Add records as they come.', 'success');
    app.go('#/dashboard');
  }

  app.openOnboarding = function () {
    const body = '<div class="onboard">' +
        '<div class="onboard-lead">' +
          '<span class="onboard-mark"><img src="assets/icons/icon.svg" alt="" width="58" height="58"></span>' +
          '<p>Everything an Administrative Officer juggles — <strong>201 files</strong>, <strong>DTRs and leave</strong>, <strong>benefits</strong>, <strong>procurement and inventory</strong>, and <strong>MOOE</strong> — organized in one calm workspace.</p>' +
        '</div>' +
        '<div class="onboard-grid">' +
          '<div class="onboard-card onboard-card--blue"><span class="onboard-card-icon">' + AO.icon('users', 19) + '</span><strong>Personnel</strong><span>201 checklists, DTR consolidation, leave, benefits, and GSIS / PhilHealth / Pag-IBIG follow-ups.</span></div>' +
          '<div class="onboard-card onboard-card--green"><span class="onboard-card-icon">' + AO.icon('package', 19) + '</span><strong>Property &amp; Supply</strong><span>SIP-aligned procurement, stock levels that flag reorders, and ICS / PAR / RIS issuances.</span></div>' +
          '<div class="onboard-card onboard-card--gold"><span class="onboard-card-icon">' + AO.icon('coins', 19) + '</span><strong>Financial</strong><span>MOOE allotments, disbursements, liquidation deadlines, and SDO report tracking.</span></div>' +
        '</div>' +
        '<div class="onboard-privacy">' + AO.icon('lock', 17) + '<span><strong>Private by design.</strong> Records stay in this browser or on this device — no server, no internet needed. Export a backup anytime from Settings.</span></div>' +
      '</div>';
    const footer = '<div class="onboard-actions">' +
        '<button type="button" class="btn btn-ghost onboard-blank" data-action="onboard-blank">Start with a blank desk</button>' +
        '<div class="onboard-actions-main">' +
          '<button type="button" class="btn btn-outline" data-action="onboard-sample">' + AO.icon('sparkles', 16) + ' Explore with sample data</button>' +
          '<button type="button" class="btn btn-primary" data-action="onboard-setup" data-autofocus>' + AO.icon('arrowRight', 16) + ' Set up my workspace</button>' +
        '</div>' +
      '</div>';
    app.modal({
      title: 'Welcome to AO Desk',
      subtitle: 'The calm, local-first workspace for DepEd Administrative Officers.',
      size: 'lg', form: false, closable: false, body: body, footerHtml: footer, ariaLabel: 'Welcome to AO Desk'
    });
  };

  /* =========================================================
     PWA install
     ========================================================= */

  let deferredPrompt = null;

  function initPWA() {
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      AO.canInstall = true;
      if (!modalState) renderChrome();
    });
    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      AO.canInstall = false;
      renderChrome();
      app.toast('AO Desk is installed on this device.', 'success');
    });
    if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
      const register = function () {
        navigator.serviceWorker.register('sw.js').catch(function (err) {
          console.warn('AO Desk: service worker registration failed.', err);
        });
      };
      if (document.readyState === 'complete') register();
      else window.addEventListener('load', register);
    }
  }

  /* =========================================================
     Core actions
     ========================================================= */

  const actions = AO.actions;

  actions['reload-app'] = function () { window.location.reload(); };
  actions['close-sidebar'] = function () { closeSidebar(); };
  actions['toggle-sidebar'] = function () { toggleSidebar(); };
  actions['toggle-quick-add'] = function () {
    AO.ui.quickAddOpen = !AO.ui.quickAddOpen;
    renderChrome();
    if (AO.ui.quickAddOpen) {
      const first = document.querySelector('.quick-menu .quick-item');
      if (first) { try { first.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
    }
  };
  actions['open-command'] = function () { openCommand(); };
  actions['close-command'] = function () { closeCommand(true); };
  actions['cmd-run'] = function (el) { runCommand(Number(el.dataset.index)); };

  actions['modal-close'] = function () { cancelModal(); };
  actions['modal-cancel'] = function () { cancelModal(); };
  actions['modal-backdrop'] = function () { cancelModal(); };
  actions['modal-confirm'] = function () {
    if (!modalState || modalState.kind !== 'confirm') return;
    const cb = modalState.opts && modalState.opts.onConfirm;
    closeModal({ submitted: true, restoreFocus: false });
    if (typeof cb === 'function') {
      try { cb(); } catch (err) {
        console.error('AO Desk confirm error:', err);
        app.toast('That action could not be completed.', 'error');
      }
    }
  };

  actions['onboard-setup'] = function () { AO.Editors.openWorkspace({ isOnboarding: true }); };
  actions['onboard-sample'] = function () {
    closeAllOverlays();
    applySampleWorkspace();
  };
  actions['onboard-blank'] = function () {
    closeAllOverlays();
    applyBlankWorkspace(false, 'Fresh desk ready. Add records as they come.');
  };

  actions['export-json'] = function () {
    try {
      const blob = new Blob([AO.Store.exportText()], { type: 'application/json;charset=utf-8;' });
      U.downloadBlob('ao-desk-backup-' + U.todayISO() + '.json', blob);
      app.toast('Backup exported. Keep the file somewhere safe.', 'success');
    } catch (err) {
      console.error('AO Desk export error:', err);
      app.toast('The backup could not be exported in this browser.', 'error');
    }
  };

  actions['import-json'] = function () {
    const input = $('import-file');
    if (!input) return;
    input.value = '';
    input.click();
  };

  function onImportFile(e) {
    const input = e.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      app.toast('That backup file is larger than 8 MB. Please check that you selected the right file.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onerror = function () { app.toast('That file could not be read. Please try again.', 'error'); };
    reader.onload = function () {
      const result = AO.Store.parseImported(String(reader.result || ''));
      if (!result.ok) { app.toast(result.error, 'error'); return; }
      const data = result.data;
      const counts = {};
      AO.Store.collections.forEach(function (name) { counts[name] = (data[name] || []).length; });
      const summary = counts.employees + ' ' + U.plural(counts.employees, 'employee') + ', ' + counts.procurements + ' ' + U.plural(counts.procurements, 'procurement') + ', ' + counts.disbursements + ' ' + U.plural(counts.disbursements, 'disbursement') + ', and ' + counts.tasks + ' ' + U.plural(counts.tasks, 'task');
      const proceed = function () {
        resetUi();
        AO.Store.replace(data);
        AO.Store.state.meta.onboarded = true;
        AO.Store.save();
        if (modalState) closeModal({ submitted: true, restoreFocus: false });
        app.toast('Backup restored — ' + summary + '.', 'success');
        app.go('#/dashboard');
      };
      if (I.hasData()) {
        app.confirm({
          title: 'Replace current workspace?', icon: 'upload', tone: 'primary', confirmLabel: 'Import & replace',
          message: 'This backup contains ' + summary + '. Importing it will replace the records currently stored in this browser. Export a backup of your current data first if you need to keep it.',
          onConfirm: proceed
        });
      } else {
        proceed();
      }
    };
    reader.readAsText(file);
  }

  actions['load-sample'] = function () {
    if (!I.hasData()) { applySampleWorkspace(); return; }
    const isSample = S().meta.isSample;
    app.confirm({
      title: isSample ? 'Reset the sample workspace?' : 'Load sample data?',
      icon: 'sparkles', tone: 'primary', confirmLabel: isSample ? 'Reload sample data' : 'Load sample data',
      message: isSample
        ? 'Replace the demo records in this workspace with a fresh sample school? Any changes you made to the sample data will be lost.'
        : 'Replace the records currently in this browser with a realistic demo school (10 employees, procurement, inventory, MOOE records, and tasks)? Export a backup first if you want to keep your current records.',
      onConfirm: applySampleWorkspace
    });
  };

  function confirmBlank(title, confirmLabel, message, successMessage) {
    app.confirm({
      title: title, icon: 'refresh', tone: 'primary', confirmLabel: confirmLabel, message: message,
      onConfirm: function () { applyBlankWorkspace(true, successMessage); }
    });
  }

  actions['start-blank'] = function () {
    const hasData = I.hasData();
    const isSample = S().meta.isSample;
    let message;
    if (hasData) message = 'Remove all records from this workspace? Your workspace profile (school name, AO details, and liquidation period) stays, but the ' + (isSample ? 'sample records' : 'records currently stored') + ' will be cleared. Export a backup first if you might need them.';
    else message = 'Clear the workspace back to an empty desk? Your workspace profile is kept so you can begin encoding.';
    confirmBlank('Start with a blank desk?', 'Clear records & start blank', message, 'Blank desk ready. Add your own records as they come.');
  };

  actions['dismiss-sample'] = function () {
    confirmBlank('Remove sample data?', 'Start fresh', 'Remove the sample records and start with a blank desk? Your workspace profile is kept; export a backup first if you want to keep anything you changed.', 'Sample data removed. Your blank desk is ready.');
  };

  actions['erase-all'] = function () {
    app.confirm({
      title: 'Erase all data?', icon: 'trash', tone: 'danger', confirmLabel: 'Erase everything',
      message: 'This permanently removes every record and workspace detail stored in this browser, and returns AO Desk to the welcome screen. Export a backup first if you might need these records. This cannot be undone.',
      onConfirm: function () {
        resetUi();
        AO.Store.erase();
        AO.Store.save();
        closeAllOverlays();
        app.go('#/dashboard');
        app.openOnboarding();
        app.toast('All data erased from this browser.', 'info');
      }
    });
  };

  actions['install-app'] = function () {
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    if (standalone) { app.toast('AO Desk is already installed on this device.', 'info'); return; }
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      AO.canInstall = false;
      renderChrome();
      promptEvent.prompt();
      if (promptEvent.userChoice && typeof promptEvent.userChoice.then === 'function') {
        promptEvent.userChoice.then(function (choice) {
          if (choice && choice.outcome === 'accepted') app.toast('Installing AO Desk — look for it on your home screen or app list.', 'success');
          else app.toast('Install cancelled. You can install anytime from your browser menu.', 'info');
        }).catch(function () { /* ignore */ });
      }
      return;
    }
    if (!window.isSecureContext) {
      app.toast('Install works from the AO Desk website over HTTPS. Open ' + AO.pagesUrl + ' in Chrome or Edge, then choose Install from the address bar or browser menu.', 'info');
      return;
    }
    app.toast('To install AO Desk, open your browser menu and choose “Install app” or “Add to Home screen”.', 'info');
  };

  /* =========================================================
     Global event wiring
     ========================================================= */

  function globalClick(e) {
    const actionEl = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!actionEl) {
      if (AO.ui.quickAddOpen && !(e.target.closest && e.target.closest('.quick-add'))) {
        AO.ui.quickAddOpen = false;
        renderChrome();
      }
      return;
    }
    const action = actionEl.dataset.action;
    if (!action) return;
    if (actionEl.disabled || actionEl.getAttribute('aria-disabled') === 'true') {
      e.preventDefault();
      return;
    }
    const handler = actions[action];
    if (typeof handler !== 'function') return;
    e.preventDefault();

    const wasQuickOpen = AO.ui.quickAddOpen;
    const insideQuick = !!(actionEl.closest && actionEl.closest('.quick-menu'));
    if (wasQuickOpen && action !== 'toggle-quick-add') {
      AO.ui.quickAddOpen = false;
      if (!insideQuick) renderChrome();
    }
    try {
      handler(actionEl, e);
    } catch (err) {
      console.error('AO Desk action error (' + action + '):', err);
      app.toast('Something went wrong while running that action.', 'error');
    }
    if (wasQuickOpen && insideQuick && AO.ui.quickAddOpen) {
      /* defensive: menu should always close after an item is picked */
      AO.ui.quickAddOpen = false;
      if (!modalState && !cmdState) renderChrome();
    } else if (wasQuickOpen && insideQuick) {
      /* If the action opened a modal without re-rendering chrome, close the menu behind it. */
      const menu = document.querySelector('.quick-menu');
      if (menu) { menu.remove(); const btn = document.querySelector('.quick-add-btn'); if (btn) btn.setAttribute('aria-expanded', 'false'); }
    }
  }

  function globalKeydown(e) {
    const key = e.key;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (key === 'k' || key === 'K')) {
      e.preventDefault();
      if (cmdState) closeCommand(true);
      else if (!modalState) openCommand();
      return;
    }
    if (key === 'Escape') {
      if (cmdState) { e.preventDefault(); closeCommand(true); return; }
      if (AO.ui.quickAddOpen) {
        AO.ui.quickAddOpen = false;
        renderChrome();
        const btn = document.querySelector('.quick-add-btn');
        if (btn) { try { btn.focus({ preventScroll: true }); } catch (err) { /* ignore */ } }
        return;
      }
      if (modalState) {
        e.preventDefault();
        if (modalState.kind === 'confirm') cancelModal();
        else cancelModal();
        return;
      }
      const appEl = $('app');
      if (appEl && appEl.classList.contains('is-sidebar-open')) closeSidebar();
      return;
    }
    if (key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !modalState && !cmdState && !isEditableTarget(e.target)) {
      e.preventDefault();
      openCommand();
    }
  }

  function onOfflineChange() {
    AO.ui.offline = !navigator.onLine;
    renderChrome();
  }

  /* =========================================================
     Init
     ========================================================= */

  function init() {
    AO.Store.load();
    AO.ui.filters = AO.ui.filters || {};
    AO.ui.offline = AO.ui.offline === undefined ? !navigator.onLine : AO.ui.offline;

    const viewEl = $('view');
    if (viewEl) {
      viewEl.addEventListener('input', handleFilterEvent);
      viewEl.addEventListener('change', handleFilterEvent);
    }
    document.addEventListener('click', globalClick);
    document.addEventListener('keydown', globalKeydown);
    window.addEventListener('hashchange', handleRoute);
    window.addEventListener('online', onOfflineChange);
    window.addEventListener('offline', onOfflineChange);
    const importInput = $('import-file');
    if (importInput) importInput.addEventListener('change', onImportFile);

    if (AO.Auth) {
      AO.Auth.begin({
        onAuthed: function (acct) {
          if (acct && acct.name && !S().meta.aoName) S().meta.aoName = acct.name;
          startWorkspace();
        }
      });
    } else {
      startWorkspace();
    }
  }

  function startWorkspace() {
    const raw = parseHash();
    if (!window.location.hash || raw === '') {
      try { window.history.replaceState(null, '', '#/dashboard'); } catch (err) { /* ignore */ }
    }

    handleRoute();
    initPWA();

    if (!S().meta.onboarded) {
      app.openOnboarding();
    }
  }

  AO.engine = { routes: ROUTES, openCommand: openCommand, closeCommand: closeCommand, handleRoute: handleRoute };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
