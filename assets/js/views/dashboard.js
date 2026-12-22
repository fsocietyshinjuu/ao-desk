/* AO Desk — dashboard view */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const UI = AO.UI;
  const I = AO.Insights;

  function hero(attn, k) {
    const m = AO.Store.state.meta;
    const firstName = m.aoName ? U.firstName(m.aoName) : 'Administrator';
    const hasData = I.hasData();
    const attnCount = I.attentionCount(attn);
    const next = k.tasks.next;
    const now = new Date();
    const weekday = now.toLocaleDateString('en-PH', { weekday: 'long' });
    const day = now.getDate();
    const monthYear = now.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });

    let title, sub;
    if (!hasData) {
      title = 'A clean desk, ready when you are.';
      sub = 'Add your first record, or load the sample workspace to see how AO Desk keeps personnel, property, and finance together.';
    } else if (attnCount > 0) {
      title = attnCount + ' ' + U.plural(attnCount, 'item') + ' could use your attention today.';
      sub = next ? 'Next deadline: ' + next.title + ' — ' + U.relativeDay(next.dueDate).toLowerCase() + '.' : 'Take them one at a time — your checklists, trackers, and quick actions are all here.';
    } else {
      title = 'Your desk is in good shape today.';
      sub = next ? 'Next up: ' + next.title + ' — ' + U.relativeDay(next.dueDate).toLowerCase() + '.' : 'No urgent items or upcoming deadlines. A good time to catch up on records or plan ahead.';
    }

    const chips = [];
    if (attnCount > 0) chips.push('<span class="hero-chip hero-chip--alert">' + AO.icon('alertCircle', 15) + attnCount + ' needing attention</span>');
    if (m.schoolYear) chips.push('<span class="hero-chip">' + AO.icon('calendar', 15) + U.esc(m.schoolYear) + '</span>');
    if (m.schoolName) chips.push('<span class="hero-chip">' + AO.icon('building', 15) + U.esc(U.truncate(m.schoolName, 42)) + '</span>');
    if (m.isSample) chips.push('<span class="hero-chip hero-chip--gold">' + AO.icon('sparkles', 15) + 'Sample workspace</span>');

    return '<section class="hero">' +
      '<div class="hero-main">' +
        '<div class="hero-greet">' + U.esc(U.greeting()) + ', ' + U.esc(firstName) + '</div>' +
        '<h1 class="hero-title">' + U.esc(title) + '</h1>' +
        '<p class="hero-sub">' + U.esc(sub) + '</p>' +
        '<div class="hero-chips">' + chips.join('') + '</div>' +
      '</div>' +
      '<div class="hero-side">' +
        '<div class="date-tile" aria-label="' + U.esc(weekday + ', ' + monthYear + ' ' + day) + '">' +
          '<span class="date-weekday">' + U.esc(weekday) + '</span>' +
          '<strong class="date-day">' + day + '</strong>' +
          '<span class="date-month">' + U.esc(monthYear) + '</span>' +
        '</div>' +
        (m.aoName ? '<div class="hero-ao">' + UI.avatar(m.aoName, { small: true }) + '<div><strong>' + U.esc(m.aoName) + '</strong><span>' + U.esc(m.aoTitle || 'Administrative Officer') + '</span></div></div>' : '') +
      '</div>' +
    '</section>';
  }

  function kpiCard(o) {
    return '<a class="kpi kpi--' + o.tone + '" href="' + o.href + '">' +
      '<div class="kpi-top"><span class="kpi-icon">' + AO.icon(o.icon, 21) + '</span><span class="kpi-link">' + AO.icon('arrowUpRight', 17) + '</span></div>' +
      '<div class="kpi-label">' + U.esc(o.label) + '</div>' +
      '<div class="kpi-value">' + o.value + '</div>' +
      '<div class="kpi-caption">' + U.esc(o.caption) + '</div>' +
      (o.pct !== null && o.pct !== undefined ? '<div class="kpi-progress">' + UI.progress(o.pct, o.progressTone || o.tone) + '</div>' : '') +
      '<div class="kpi-foot">' + o.foot + '</div>' +
    '</a>';
  }

  function kpis(k, year) {
    const p = k.employees;
    const pr = k.property;
    const f = k.finance;
    const t = k.tasks;
    const personnelTone = !p.active ? 'blue' : p.filesPct >= 85 ? 'green' : p.filesPct >= 65 ? 'amber' : 'red';
    const personnel = kpiCard({
      href: '#/personnel/files', icon: 'folderCheck', tone: 'blue',
      label: 'Personnel', value: p.filesComplete + '<span class="kpi-slash">/' + p.active + '</span>',
      caption: '201 files complete', pct: p.active ? p.filesPct : 0, progressTone: personnelTone === 'blue' ? 'blue' : personnelTone,
      foot: '<span>' + (p.active - p.filesComplete) + ' incomplete</span><span class="foot-dot">·</span><span>' + p.pendingLeaves + ' leave ' + U.plural(p.pendingLeaves, 'application') + ' pending</span>'
    });
    const lowTone = pr.outOfStock ? 'red' : pr.lowStock ? 'amber' : 'green';
    const property = kpiCard({
      href: '#/property/procurement', icon: 'package', tone: 'green',
      label: 'Property & Supply', value: String(pr.active), caption: 'active procurements', pct: pr.total ? pr.donePct : 0,
      foot: '<span>' + U.esc(U.pesoCompact(pr.activeValue)) + ' in progress</span><span class="foot-dot">·</span><span class="foot-' + lowTone + '">' + pr.lowStock + ' low stock</span>' + (pr.delivered ? '<span class="foot-dot">·</span><span class="foot-amber">' + pr.delivered + ' for inspection</span>' : '')
    });
    const budgetSet = f.totalBudget > 0;
    const finance = kpiCard({
      href: '#/finance/mooe', icon: 'coins', tone: 'gold',
      label: 'Financial · ' + year, value: budgetSet ? f.utilPct + '%' : '—', caption: budgetSet ? 'MOOE utilized' : 'No MOOE budget yet',
      pct: budgetSet ? f.utilPct : 0, progressTone: f.utilPct > 100 ? 'red' : f.utilPct >= 85 ? 'amber' : 'blue',
      foot: budgetSet
        ? '<span>' + U.esc(U.pesoCompact(U.num(f.available))) + ' available</span><span class="foot-dot">·</span><span class="' + (f.overdueLiqAll ? 'foot-red' : '') + '">' + f.overdueLiqAll + ' overdue ' + U.plural(f.overdueLiqAll, 'liquidation') + '</span>'
        : '<span>Add budget allotments in Finance</span>'
    });
    const deadlines = kpiCard({
      href: '#/tasks', icon: 'checklist', tone: 'violet',
      label: 'Deadlines', value: String(t.open), caption: 'open tasks', pct: t.total ? t.donePct : 0,
      foot: '<span class="' + (t.overdue ? 'foot-red' : '') + '">' + t.overdue + ' overdue</span><span class="foot-dot">·</span><span>' + t.dueSoon + ' due in 7 days</span>'
    });
    return '<section class="kpi-grid" aria-label="Key figures">' + personnel + property + finance + deadlines + '</section>';
  }

  function attentionCard(attn) {
    const showAll = !!AO.ui.showAllAttention;
    const limit = showAll ? attn.length : 6;
    const items = attn.slice(0, limit);
    let body;
    if (!attn.length) {
      body = '<div class="clear-state">' +
        '<span class="clear-icon">' + AO.icon('checkCircle', 26) + '</span>' +
        '<div><strong>Nothing urgent right now</strong><span>No overdue liquidations, pending leave, or missed submissions. Keep it up.</span></div>' +
      '</div>';
    } else {
      body = '<div class="attention-list">' + items.map(function (a) {
        return '<a class="attention-item attention-item--' + a.tone + '" href="' + a.route + '">' +
          '<span class="attention-icon">' + AO.icon(a.icon, 19) + '</span>' +
          '<span class="attention-body"><span class="attention-title">' + U.esc(a.title) + '</span><span class="attention-meta">' + U.esc(a.meta) + '</span></span>' +
          '<span class="attention-side"><span class="attention-count">' + a.count + '</span>' + AO.icon('chevronRight', 17) + '</span>' +
        '</a>';
      }).join('') + '</div>';
      if (attn.length > 6) {
        body += '<button class="link-btn attention-toggle" data-action="toggle-attention">' + (showAll ? 'Show less' : 'Show ' + (attn.length - 6) + ' more ' + U.plural(attn.length - 6, 'item')) + AO.icon(showAll ? 'chevronDown' : 'chevronRight', 15) + '</button>';
      }
    }
    return '<section class="card attention-card">' +
      '<div class="card-head"><div><h2 class="card-title">Needs attention</h2><p class="card-sub">Items that are overdue, due soon, or waiting for action.</p></div>' +
      (attn.length ? '<span class="pill-count">' + I.attentionCount(attn) + ' ' + U.plural(I.attentionCount(attn), 'item') + '</span>' : '') +
      '</div>' + body + '</section>';
  }

  function operationsCard(ops) {
    if (!ops.checks.length) return '';
    const onTrack = ops.checks.filter(function (c) { return c.pct >= 85; }).length;
    const rows = ops.checks.map(function (c) {
      return '<a class="check-row" href="' + c.route + '">' +
        '<span class="check-icon check-icon--' + c.tone + '">' + AO.icon(c.icon, 18) + '</span>' +
        '<span class="check-main"><span class="check-top"><span class="check-label">' + U.esc(c.label) + '</span><span class="check-val">' + c.done + '/' + c.total + '</span></span>' + UI.progress(c.pct, c.tone) + '</span>' +
      '</a>';
    }).join('');
    return '<section class="card ops-card">' +
      '<div class="card-head"><div><h2 class="card-title">Operations check</h2><p class="card-sub">' + onTrack + ' of ' + ops.checks.length + ' routine checks on track.</p></div></div>' +
      '<div class="ops-top">' +
        '<div class="gauge gauge--' + ops.tone + '" style="--score:' + ops.score + '" role="img" aria-label="Operations score ' + ops.score + ' percent">' +
          '<div class="gauge-inner"><strong>' + ops.score + '%</strong><span>on track</span></div>' +
        '</div>' +
        '<div class="ops-copy"><strong>' + (ops.score >= 85 ? 'Steady and compliant.' : ops.score >= 65 ? 'Mostly on track.' : 'A few gaps to close.') + '</strong>' +
        '<p>' + (ops.score >= 85 ? 'Routine compliance is in good shape. Keep recording as you go.' : 'Tap a check to jump straight to the records that need a little attention.') + '</p></div>' +
      '</div>' +
      '<div class="check-list">' + rows + '</div>' +
    '</section>';
  }

  function weekCard(tasks) {
    const list = tasks.slice(0, 5);
    let body;
    if (!list.length) {
      body = '<div class="soft-empty">' + AO.icon('checkCircle', 20) + '<span>No open tasks due in the next 7 days.</span></div>';
    } else {
      body = '<div class="mini-tasks">' + list.map(function (t) {
        const overdue = t.dueDate && t.dueDate < U.todayISO();
        return '<div class="mini-task' + (overdue ? ' is-overdue' : '') + '">' +
          '<button class="task-tick" data-action="task-toggle" data-id="' + U.esc(t.id) + '" aria-label="Mark task done" title="Mark as done">' + AO.icon('circle', 19) + '</button>' +
          '<div class="mini-task-body">' +
            '<button class="mini-task-title" data-action="task-edit" data-id="' + U.esc(t.id) + '">' + U.esc(t.title) + '</button>' +
            '<div class="mini-task-meta">' + UI.dueLabel(t.dueDate) + '<span class="foot-dot">·</span>' + U.esc(t.module) + '</div>' +
          '</div>' +
          UI.priority(t.priority) +
        '</div>';
      }).join('') + '</div>';
    }
    return '<section class="card">' +
      '<div class="card-head"><div><h2 class="card-title">This week</h2><p class="card-sub">Open tasks due within seven days, including overdue ones.</p></div><a class="card-link" href="#/tasks">All tasks ' + AO.icon('arrowRight', 14) + '</a></div>' +
      body +
      '<div class="card-foot"><button class="btn btn-ghost btn-sm" data-action="task-new">' + AO.icon('plus', 16) + ' Add task</button></div>' +
    '</section>';
  }

  function quickCard() {
    const actions = [
      { action: 'employee-new', icon: 'users', tone: 'blue', label: 'Add employee', sub: 'Personnel record' },
      { action: 'leave-new', icon: 'userCheck', tone: 'amber', label: 'Record leave', sub: 'With auto day count' },
      { action: 'dtr-new', icon: 'clock', tone: 'teal', label: 'Add DTR record', sub: 'Monthly consolidation' },
      { action: 'issuance-new', icon: 'arrowUpFromLine', tone: 'green', label: 'Issue supplies', sub: 'ICS · PAR · RIS' },
      { action: 'disbursement-new', icon: 'receipt', tone: 'gold', label: 'Record disbursement', sub: 'Track to liquidation' },
      { action: 'task-new', icon: 'checklist', tone: 'violet', label: 'Add task', sub: 'Never miss a deadline' }
    ];
    return '<section class="card">' +
      '<div class="card-head"><div><h2 class="card-title">Quick actions</h2><p class="card-sub">The tasks you do most often, one click away.</p></div></div>' +
      '<div class="quick-grid">' + actions.map(function (a) {
        return '<button class="quick-tile" data-action="' + a.action + '">' +
          '<span class="quick-icon quick-icon--' + a.tone + '">' + AO.icon(a.icon, 19) + '</span>' +
          '<span class="quick-text"><strong>' + U.esc(a.label) + '</strong><small>' + U.esc(a.sub) + '</small></span>' +
        '</button>';
      }).join('') + '</div>' +
    '</section>';
  }

  function startPanel() {
    const tiles = [
      { action: 'employee-new', icon: 'users', title: 'Add your first employee', text: 'Start the roster and track 201 file requirements.' },
      { action: 'disbursement-new', icon: 'receipt', title: 'Record a disbursement', text: 'Track MOOE spending from obligation to liquidation.' },
      { action: 'inventory-new', icon: 'package', title: 'Add an inventory item', text: 'Keep stock levels and reorder points in view.' },
      { action: 'task-new', icon: 'checklist', title: 'Capture a deadline', text: 'Put the next report or follow-up on your task list.' }
    ];
    return '<section class="card start-card">' +
      '<div class="start-head"><span class="start-mark">' + AO.icon('sparkles', 24) + '</span><div><h2>Start with what you need today</h2><p>Nothing here yet — and that is perfectly fine. Add records as they come, or explore the sample workspace to see everything in action.</p></div></div>' +
      '<div class="start-grid">' + tiles.map(function (t) {
        return '<button class="start-tile" data-action="' + t.action + '"><span class="start-tile-icon">' + AO.icon(t.icon, 20) + '</span><span><strong>' + U.esc(t.title) + '</strong><small>' + U.esc(t.text) + '</small></span>' + AO.icon('arrowRight', 16) + '</button>';
      }).join('') + '</div>' +
      '<div class="start-foot"><button class="btn btn-outline btn-sm" data-action="load-sample">' + AO.icon('sparkles', 16) + ' Explore with sample data</button><span class="muted">You can replace it with your own records anytime.</span></div>' +
    '</section>';
  }

  function render() {
    const year = U.currentYear();
    const attn = I.buildAttention();
    const k = I.dashboardKpis();
    const hasData = I.hasData();
    let html = '<div class="view dashboard">' + hero(attn, k) + '</div>';

    if (!hasData) {
      html = '<div class="view dashboard">' + hero(attn, k) + startPanel() + '</div>';
      return html;
    }

    const ops = I.operationsCheck();
    const week = I.tasksThisWeek();
    return '<div class="view dashboard">' +
      hero(attn, k) +
      kpis(k, year) +
      '<div class="dash-grid dash-grid--top">' + attentionCard(attn) + operationsCard(ops) + '</div>' +
      '<div class="dash-grid dash-grid--bottom">' + weekCard(week) + quickCard() + '</div>' +
      '<div class="sr-only" aria-live="polite">Dashboard updated.</div>' +
    '</div>';
  }

  AO.views = AO.views || {};
  AO.views.dashboard = { render: render };

  AO.actions['toggle-attention'] = function () {
    AO.ui.showAllAttention = !AO.ui.showAllAttention;
    AO.app.refresh();
  };
})();
