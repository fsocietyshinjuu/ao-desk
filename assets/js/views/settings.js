/* AO Desk — settings & workspace view */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const I = AO.Insights;
  const UI = AO.UI;

  function S() { return AO.Store.state; }
  function esc(v) { return U.esc(v); }

  const COUNT_DEFS = [
    { group: 'Personnel', items: [
      { key: 'employees', label: 'Employees', icon: 'users', route: '#/personnel/files' },
      { key: 'dtr', label: 'DTR records', icon: 'clock', route: '#/personnel/dtr' },
      { key: 'leaves', label: 'Leave applications', icon: 'userCheck', route: '#/personnel/leave' },
      { key: 'benefitCases', label: 'Benefit cases', icon: 'heart', route: '#/personnel/benefits' },
      { key: 'agencyRequests', label: 'Agency requests', icon: 'building', route: '#/personnel/agencies' }
    ] },
    { group: 'Property & Supply', items: [
      { key: 'procurements', label: 'Procurements', icon: 'truck', route: '#/property/procurement' },
      { key: 'inventory', label: 'Inventory items', icon: 'package', route: '#/property/inventory' },
      { key: 'issuances', label: 'Issuances', icon: 'arrowUpFromLine', route: '#/property/issuances' }
    ] },
    { group: 'Finance', items: [
      { key: 'budgets', label: 'Budget allotments', icon: 'wallet', route: '#/finance/budget' },
      { key: 'disbursements', label: 'Disbursements', icon: 'receipt', route: '#/finance/mooe' },
      { key: 'submissions', label: 'SDO submissions', icon: 'send', route: '#/finance/submissions' }
    ] },
    { group: 'Workspace', items: [
      { key: 'tasks', label: 'Tasks', icon: 'checklist', route: '#/tasks' }
    ] }
  ];

  function profileRow(label, value, fallback) {
    const text = value ? esc(value) : '<span class="muted">' + esc(fallback || 'Not set') + '</span>';
    return '<div class="profile-row"><dt>' + esc(label) + '</dt><dd>' + text + '</dd></div>';
  }

  function storageSize() {
    try {
      const raw = JSON.stringify(S());
      if (typeof Blob !== 'undefined') return new Blob([raw]).size;
      return raw.length;
    } catch (err) { return 0; }
  }

  function fmtBytes(n) {
    if (n < 1024) return n + ' bytes';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }

  function localTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function render() {
    const m = S().meta;
    const acct = AO.Auth ? AO.Auth.account() : null;
    const counts = I.dataCounts();
    const hasData = I.hasData();
    const size = storageSize();
    const updated = localTime(m.updatedAt);

    const profile =
      '<section class="card settings-card">' +
        '<div class="card-head"><div><h2 class="card-title">Workspace profile</h2><p class="card-sub">Shown in the sidebar and printed on your Situation Report.</p></div>' +
          '<span class="settings-icon">' + AO.icon('building', 20) + '</span></div>' +
        (m.isSample
          ? '<div class="note note--gold settings-note">' + AO.icon('sparkles', 18) + '<div><strong>You are exploring a sample workspace.</strong> Records are realistic demo data stored only in this browser. Start fresh when you are ready to encode your own.</div></div>'
          : '') +
        '<dl class="profile-list">' +
          profileRow('School / office', m.schoolName, 'Add your school or office name') +
          profileRow('School ID', m.schoolId) +
          profileRow('Schools Division Office', m.division) +
          profileRow('District', m.district) +
          profileRow('School year', m.schoolYear) +
          profileRow('Administrative Officer', m.aoName) +
          profileRow('Position / title', m.aoTitle) +
          profileRow('Liquidation period', m.liquidationDays + ' days') +
          (acct ? profileRow('DepEd account', acct.email) : '') +
        '</dl>' +
        '<div class="settings-actions">' +
          '<button class="btn btn-primary btn-sm" data-action="workspace-edit">' + AO.icon('edit', 15) + ' Edit workspace details</button>' +
          '<button class="btn btn-ghost btn-sm" data-action="account-sign-out">' + AO.icon('lock', 15) + ' Sign out</button>' +
        '</div>' +
      '</section>';

    const backup =
      '<section class="card settings-card">' +
        '<div class="card-head"><div><h2 class="card-title">Backup &amp; restore</h2><p class="card-sub">Your records live only in this browser. Export a backup regularly.</p></div>' +
          '<span class="settings-icon">' + AO.icon('database', 20) + '</span></div>' +
        '<p class="settings-text">A backup file contains every employee, record, and setting in this workspace as a single JSON file. Keep one on a USB drive or your Google Drive — especially before clearing browser data or switching computers.</p>' +
        '<div class="settings-btn-row">' +
          '<button class="btn btn-outline" data-action="export-json">' + AO.icon('download', 16) + ' Export backup (.json)</button>' +
          '<button class="btn btn-outline" data-action="import-json">' + AO.icon('upload', 16) + ' Import backup</button>' +
        '</div>' +
        '<div class="settings-meta">' +
          '<span>' + AO.icon('database', 14) + ' About ' + esc(fmtBytes(size)) + ' stored locally</span>' +
          (updated ? '<span>' + AO.icon('clock', 14) + ' Last saved ' + esc(updated) + '</span>' : '') +
        '</div>' +
        '<p class="settings-fine">Importing a backup replaces the records currently in this workspace. Nothing is uploaded to the internet.</p>' +
      '</section>';

    const dataTools =
      '<section class="card settings-card">' +
        '<div class="card-head"><div><h2 class="card-title">Sample data &amp; fresh start</h2><p class="card-sub">Reset the records in this workspace without changing how the app works.</p></div>' +
          '<span class="settings-icon">' + AO.icon('refresh', 20) + '</span></div>' +
        '<div class="setting-rows">' +
          '<div class="setting-row"><div><strong>Explore with sample data</strong><p>Load a realistic demo school with personnel, procurement, inventory, and finance records. Good for learning the app.</p></div>' +
            '<button class="btn btn-soft btn-sm" data-action="load-sample">' + AO.icon('sparkles', 15) + (m.isSample ? ' Reload sample data' : ' Load sample data') + '</button></div>' +
          '<div class="setting-row"><div><strong>Start with a blank desk</strong><p>Clear all records but keep your workspace profile (school name, AO details, and liquidation period).</p></div>' +
            '<button class="btn btn-soft btn-sm" data-action="start-blank"' + (hasData ? '' : ' disabled') + '>' + AO.icon('fileText', 15) + ' Start blank</button></div>' +
          '<div class="setting-row setting-row--danger"><div><strong>Erase everything</strong><p>Remove all records and workspace details from this browser and return to the welcome screen. This cannot be undone.</p></div>' +
            '<button class="btn btn-danger-soft btn-sm" data-action="erase-all">' + AO.icon('trash', 15) + ' Erase all data</button></div>' +
        '</div>' +
      '</section>';

    const countsHtml = COUNT_DEFS.map(function (grp) {
      return '<div class="count-group"><h3 class="count-group-title">' + esc(grp.group) + '</h3><div class="count-grid">' + grp.items.map(function (it) {
        return '<a class="count-tile" href="' + it.route + '">' +
          '<span class="count-icon">' + AO.icon(it.icon, 17) + '</span>' +
          '<span class="count-text"><strong>' + counts[it.key] + '</strong><span>' + esc(it.label) + '</span></span>' +
        '</a>';
      }).join('') + '</div></div>';
    }).join('');

    const snapshot =
      '<section class="card settings-card settings-card--wide">' +
        '<div class="card-head"><div><h2 class="card-title">What is in this workspace</h2><p class="card-sub">' + (hasData ? 'A quick count of every kind of record you have saved. Tap a tile to open its section.' : 'Nothing encoded yet. These counts will grow as you add records.') + '</p></div>' +
          '<span class="pill-count">' + Object.keys(counts).reduce(function (acc, k) { return acc + counts[k]; }, 0) + ' records</span></div>' +
        '<div class="count-groups">' + countsHtml + '</div>' +
      '</section>';

    const appCard =
      '<section class="card settings-card settings-card--wide app-card">' +
        '<div class="app-card-main">' +
          '<span class="app-mark"><img src="assets/icons/icon.svg" alt="" width="46" height="46"></span>' +
          '<div><h2 class="app-card-title">AO Desk <span class="badge badge--gold">v' + esc(AO.version) + '</span></h2>' +
          '<p class="app-card-text">A local-first workspace for DepEd Administrative Officers — personnel, property &amp; supply, and school finance in one calm place. Works offline, needs no server, and keeps your records in this browser.</p></div>' +
        '</div>' +
        '<div class="app-card-side">' +
          '<button class="btn btn-primary btn-sm" data-action="install-app">' + AO.icon('install', 16) + ' Install app</button>' +
          '<div class="app-links">' +
            '<a href="' + esc(AO.repoUrl) + '" target="_blank" rel="noopener noreferrer">Source &amp; guide</a>' +
            '<a href="' + esc(AO.releaseUrl) + '" target="_blank" rel="noopener noreferrer">Releases</a>' +
          '</div>' +
        '</div>' +
        '<div class="app-tips">' +
          '<span>' + AO.icon('sparkles', 14) + ' Press <kbd>Ctrl</kbd> + <kbd>K</kbd> to jump anywhere</span>' +
          '<span>' + AO.icon('printer', 14) + ' Print the Situation Report from the Workspace section</span>' +
          '<span>' + AO.icon('lock', 14) + ' No servers, no tracking, local account</span>' +
        '</div>' +
      '</section>';

    return '<div class="view settings-view">' +
      UI.pageHead({
        eyebrow: 'Workspace',
        title: 'Settings & Workspace',
        subtitle: 'Set up your school profile, protect your records with backups, and manage what lives in this browser.',
        actions: '<button class="btn btn-outline" data-action="export-json">' + AO.icon('download', 16) + ' Export backup</button><button class="btn btn-primary" data-action="workspace-edit">' + AO.icon('edit', 16) + ' Edit workspace details</button>'
      }) +
      '<div class="settings-grid">' + profile + backup + dataTools + snapshot + appCard + '</div>' +
    '</div>';
  }

  AO.views = AO.views || {};
  AO.views.settings = { render: render };
})();
