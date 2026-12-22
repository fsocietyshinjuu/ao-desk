/* AO Desk — financial management views */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const C = AO.Constants;
  const I = AO.Insights;
  const UI = AO.UI;

  function S() { return AO.Store.state; }
  function esc(v) { return U.esc(v); }
  function filters() { return AO.ui.filters; }

  const TAB_DEFS = [
    { key: 'mooe', route: '#/finance/mooe', label: 'MOOE & Disbursements', icon: 'coins' },
    { key: 'liquidation', route: '#/finance/liquidation', label: 'Liquidation Queue', icon: 'receipt' },
    { key: 'submissions', route: '#/finance/submissions', label: 'SDO Submissions', icon: 'send' },
    { key: 'budget', route: '#/finance/budget', label: 'Budget Allotments', icon: 'wallet' }
  ];

  function tabCounts() {
    return {
      mooe: 0,
      liquidation: I.liquidationQueue().length,
      submissions: I.submissionSummary().total - I.submissionSummary().submitted,
      budget: 0
    };
  }

  function tabs(active) {
    const counts = tabCounts();
    return '<nav class="tabs" aria-label="Financial management sections">' + TAB_DEFS.map(function (t) {
      const n = counts[t.key];
      return '<a class="tab' + (t.key === active ? ' is-active' : '') + '" href="' + t.route + '"' + (t.key === active ? ' aria-current="page"' : '') + '>' +
        AO.icon(t.icon, 17) + '<span>' + t.label + '</span>' + (n ? '<span class="tab-badge">' + n + '</span>' : '') +
      '</a>';
    }).join('') + '</nav>';
  }

  function financeYears() {
    const set = {};
    set[U.currentYear()] = true;
    (S().budgets || []).forEach(function (b) { const y = Number(b.year); if (Number.isFinite(y) && y > 1900) set[y] = true; });
    (S().disbursements || []).forEach(function (d) { const y = parseInt(I.disbursementYear(d), 10); if (Number.isFinite(y) && y > 1900) set[y] = true; });
    return Object.keys(set).map(Number).sort(function (a, b) { return b - a; }).map(function (y) { return { value: String(y), label: 'FY ' + y }; });
  }

  function yearPicker(id, year) {
    return '<span class="year-picker">' + AO.icon('calendar', 16) + UI.filterSelect(id, 'financeYear', financeYears(), String(year), 'Fiscal year') + '</span>';
  }

  function stageTone(stage) {
    return stage === 'Disbursed' ? 'amber' : stage === 'Liquidated' ? 'violet' : stage === 'Submitted' ? 'green' : stage === 'Obligated' ? 'slate' : 'gray';
  }

  /* =========================================================
     Disbursement stage actions
     ========================================================= */

  AO.actions['disbursement-advance'] = function (el) {
    const d = I.find(S().disbursements, el.dataset.id);
    if (!d) return;
    const next = C.DISB_NEXT[d.stage];
    if (!next) return;
    const today = U.todayISO();
    const days = U.int(S().meta.liquidationDays, 30) || 30;
    let message, toastMsg, apply;

    if (next === 'Disbursed') {
      const due = U.addDays(today, days);
      message = 'Mark ' + d.refNo + ' (' + U.peso(d.amount) + ' to ' + d.payee + ') as disbursed today? Liquidation will be due on ' + U.fmtDate(due) + ' (' + days + ' days from today). You can adjust the dates afterward by editing the record.';
      toastMsg = d.refNo + ' marked as disbursed — liquidation due ' + U.fmtDate(due) + '.';
      apply = function () {
        d.stage = 'Disbursed'; d.disbursedDate = today; d.liquidationDue = due; d.liquidatedDate = ''; d.submittedDate = '';
      };
    } else if (next === 'Liquidated') {
      message = 'Mark ' + d.refNo + ' (' + U.peso(d.amount) + ') as liquidated today? This records the liquidation date and removes the disbursement from the pending liquidation queue.';
      toastMsg = d.refNo + ' marked as liquidated.';
      apply = function () {
        d.stage = 'Liquidated'; d.liquidatedDate = today; d.submittedDate = '';
      };
    } else {
      message = 'Mark ' + d.refNo + ' (' + U.peso(d.amount) + ') as submitted to the SDO today? This completes the liquidation and submission track for this disbursement.';
      toastMsg = d.refNo + ' marked as submitted to the SDO.';
      apply = function () {
        d.stage = 'Submitted'; if (!d.liquidatedDate) d.liquidatedDate = today; d.submittedDate = today;
      };
    }

    AO.app.confirm({
      title: C.DISB_NEXT_LABEL[d.stage].replace(/^Mark/, 'Mark as') + '?',
      message: message, confirmLabel: C.DISB_NEXT_LABEL[d.stage], tone: next === 'Liquidated' ? 'success' : 'primary', icon: 'receipt',
      onConfirm: function () {
        apply();
        AO.app.commit(toastMsg, 'success');
      }
    });
  };

  /* =========================================================
     MOOE & DISBURSEMENTS
     ========================================================= */

  function categoryRows(fin) {
    if (!fin.rows.length) {
      return UI.empty({
        icon: 'wallet', title: 'No budget or disbursements for FY ' + fin.year,
        text: 'Add MOOE allotments and record disbursements to see utilization by category.',
        action: '<button class="btn btn-primary btn-sm" data-action="budget-add" data-year="' + fin.year + '">' + AO.icon('plus', 15) + ' Add allotment for FY ' + fin.year + '</button>'
      });
    }
    return '<div class="cat-list">' + fin.rows.map(function (r) {
      const tone = r.over || r.noBudget ? 'red' : r.pct >= 85 ? 'amber' : 'blue';
      const badge = r.noBudget ? UI.badge('No allotment', 'red') : r.over ? UI.badge('Over budget', 'red') : r.pct >= 85 ? UI.badge('Near limit', 'amber') : '';
      return '<div class="cat-row' + (r.over || r.noBudget ? ' is-over' : '') + '">' +
        '<div class="cat-head"><span class="cat-name">' + esc(r.category) + ' ' + badge + '</span><span class="cat-pct cat-pct--' + tone + '">' + (r.noBudget ? '—' : r.pct + '%') + '</span></div>' +
        UI.progress(Math.min(100, r.pct), tone) +
        '<div class="cat-meta"><span>Utilized <strong>' + U.peso(r.utilized) + '</strong></span><span>of ' + U.peso(r.allotment) + ' allotment</span><span class="' + (r.available < 0 ? 'neg' : '') + '">' + (r.available < 0 ? 'Over by ' + U.peso(Math.abs(r.available)) : 'Available ' + U.peso(r.available)) + '</span></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function fundCard(fin) {
    const utilTone = fin.totalBudget === 0 ? 'gray' : fin.utilPct > 100 ? 'red' : fin.utilPct >= 85 ? 'amber' : 'blue';
    const gaugeScore = U.clamp(fin.utilPct, 0, 100);
    const stages = ['Obligated', 'Disbursed', 'Liquidated', 'Submitted'];
    if (fin.stageTotals.Cancelled && fin.stageTotals.Cancelled.count) stages.push('Cancelled');
    const stageRows = stages.map(function (s) {
      const t = fin.stageTotals[s] || { count: 0, amount: 0 };
      return '<button class="stage-row" data-action="mooe-filter-stage" data-stage="' + esc(s) + '" title="Show ' + esc(s) + ' disbursements">' +
        '<span class="stage-row-name"><span class="stage-dot stage-dot--' + esc(s) + '"></span>' + esc(s) + '<span class="stage-count">' + t.count + '</span></span>' +
        '<span class="stage-amount">' + U.peso(t.amount) + '</span>' +
      '</button>';
    }).join('');

    return '<aside class="card util-card">' +
      '<div class="card-head"><div><h2 class="card-title">Fund utilization</h2><p class="card-sub">How your MOOE for FY ' + fin.year + ' is moving.</p></div></div>' +
      '<div class="util-body">' +
        '<div class="gauge gauge--lg gauge--' + utilTone + '" style="--score:' + gaugeScore + '" role="img" aria-label="Utilization ' + fin.utilPct + ' percent">' +
          '<div class="gauge-inner"><strong>' + (fin.totalBudget ? fin.utilPct + '%' : '—') + '</strong><span>' + (fin.totalBudget ? 'utilized' : 'no budget') + '</span></div>' +
        '</div>' +
        '<div class="util-legend">' +
          '<div><span>Total budget</span><strong>' + U.peso(fin.totalBudget) + '</strong></div>' +
          '<div><span>Utilized</span><strong>' + U.peso(fin.totalUtilized) + '</strong></div>' +
          '<div><span>Available</span><strong class="' + (fin.totalAvailable < 0 ? 'neg' : '') + '">' + U.peso(fin.totalAvailable) + '</strong></div>' +
        '</div>' +
      '</div>' +
      '<div class="stage-breakdown"><div class="stage-breakdown-title">Disbursements by stage</div>' + stageRows + '</div>' +
      '<p class="mini-note">Utilized includes all active disbursements (obligated, disbursed, liquidated, and submitted). Cancelled records are excluded.</p>' +
    '</aside>';
  }

  function renderMooe() {
    const f = filters();
    if (!f.financeYear) f.financeYear = String(U.currentYear());
    const year = I.financeYear();
    const fin = I.financeSummary(year);
    const search = f.mooeSearch || '';
    const cat = f.mooeCategory || 'All';
    const stage = f.mooeStage || 'All';
    const overRows = fin.rows.filter(function (r) { return r.over || r.noBudget; });

    const catsUsed = {};
    fin.rows.forEach(function (r) { catsUsed[r.category] = true; });
    const catOpts = [{ value: 'All', label: 'All categories' }].concat(C.MOOE_CATEGORIES.filter(function (c) { return catsUsed[c]; }).map(function (c) { return { value: c, label: c }; }));
    const stageOpts = [{ value: 'All', label: 'All stages' }].concat(C.DISB_STAGES.map(function (s) { return { value: s, label: s }; }));

    let rows = fin.disbAll.filter(function (d) {
      if (cat !== 'All' && d.category !== cat) return false;
      if (stage !== 'All' && d.stage !== stage) return false;
      if (search && !U.matches([d.refNo, d.payee, d.particular, d.category, d.fundSource, d.remarks, d.stage].join(' '), search)) return false;
      return true;
    });
    const hasFilters = Boolean(search || cat !== 'All' || stage !== 'All');

    const banner = overRows.length
      ? '<div class="note note--warn">' + AO.icon('alertTriangle', 18) + '<div><strong>' + overRows.length + ' categor' + (overRows.length === 1 ? 'y is' : 'ies are') + ' over or without an allotment.</strong> ' + esc(overRows.slice(0, 3).map(function (r) { return r.category; }).join(', ')) + (overRows.length > 3 ? ' and ' + (overRows.length - 3) + ' more' : '') + '. Review the budget allotments or correct the recorded disbursements.</div></div>'
      : '';

    let tableBody;
    if (!fin.disbAll.length) {
      tableBody = UI.empty({
        icon: 'receipt', title: 'No disbursements recorded for FY ' + year,
        text: 'Record cash disbursements to track obligations, liquidation deadlines, and submission to the SDO.',
        action: '<button class="btn btn-primary" data-action="disbursement-new">' + AO.icon('plus', 16) + ' Record disbursement</button>'
      });
    } else if (!rows.length) {
      tableBody = UI.empty({
        icon: 'search', title: 'No disbursements match these filters',
        text: 'Try another category, stage, or search term.',
        action: '<button class="btn btn-outline btn-sm" data-action="mooe-clear">Clear filters</button>'
      });
    } else {
      tableBody = '<div class="table-wrap"><table class="table">' +
        '<thead><tr><th>DV / Date</th><th>Payee & particulars</th><th>Category</th><th class="th-right">Amount</th><th>Stage & liquidation</th><th class="th-actions">Actions</th></tr></thead>' +
        '<tbody>' + rows.map(function (d) {
          const next = C.DISB_NEXT[d.stage];
          let timeline;
          if (d.stage === 'Obligated') timeline = '<span class="muted">Not yet disbursed</span>';
          else if (d.stage === 'Disbursed') timeline = 'Due ' + UI.dueLabel(d.liquidationDue);
          else if (d.stage === 'Liquidated') timeline = '<span class="muted">Liquidated ' + esc(d.liquidatedDate ? U.fmtDate(d.liquidatedDate) : '—') + '</span>';
          else if (d.stage === 'Submitted') timeline = '<span class="muted">Submitted ' + esc(d.submittedDate ? U.fmtDate(d.submittedDate) : '—') + '</span>';
          else timeline = '<span class="muted">Cancelled</span>';
          const overdue = d.stage === 'Disbursed' && d.liquidationDue && d.liquidationDue < U.todayISO();
          return '<tr' + (overdue ? ' class="tr-alert"' : d.stage === 'Cancelled' ? ' class="tr-muted"' : '') + '>' +
            '<td><div class="cell-stack"><button class="cell-link mono" data-action="disbursement-edit" data-id="' + esc(d.id) + '">' + esc(d.refNo || 'DV') + '</button><span class="cell-sub">' + esc(U.fmtDate(d.date)) + '</span></div></td>' +
            '<td><div class="cell-stack"><strong class="cell-title">' + esc(d.payee || '—') + '</strong><span class="cell-sub cell-sub--clamp">' + esc(U.truncate(d.particular || '', 72)) + '</span>' + (d.remarks ? '<span class="cell-sub cell-sub--note">' + esc(U.truncate(d.remarks, 60)) + '</span>' : '') + '</div></td>' +
            '<td>' + esc(d.category || '—') + '<div class="cell-sub">' + esc(d.fundSource || 'MOOE') + ' fund</div></td>' +
            '<td class="th-right"><strong>' + U.peso(d.amount) + '</strong></td>' +
            '<td>' + UI.badge(d.stage, stageTone(d.stage)) + '<div class="cell-sub">' + timeline + '</div></td>' +
            '<td><div class="row-actions row-actions--wrap">' +
              (next ? '<button class="btn btn-soft btn-sm" data-action="disbursement-advance" data-id="' + esc(d.id) + '">' + AO.icon('arrowRight', 15) + ' ' + esc(C.DISB_NEXT_LABEL[d.stage]) + '</button>' : '') +
              UI.rowBtn('disbursement-edit', d.id, 'edit', 'Edit disbursement') +
              UI.rowBtn('disbursement-delete', d.id, 'trash', 'Delete disbursement', 'btn-icon--danger') +
            '</div></td>' +
          '</tr>';
        }).join('') + '</tbody></table></div>';
    }

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Financial Management', title: 'MOOE & Disbursements',
        subtitle: 'Track your Maintenance and Other Operating Expenses from allotment to disbursement, liquidation, and SDO submission.',
        actions: yearPicker('mooe-year', year) + '<button class="btn btn-primary" data-action="disbursement-new">' + AO.icon('plus', 16) + ' Record disbursement</button>'
      }) +
      tabs('mooe') +
      UI.summaryStrip([
        { label: 'Total MOOE budget · FY ' + year, value: U.pesoCompact(fin.totalBudget), tone: 'gold', sub: fin.budgets.length + ' ' + U.plural(fin.budgets.length, 'category', 'categories') + ' with allotment' },
        { label: 'Utilized', value: U.pesoCompact(fin.totalUtilized), tone: fin.totalBudget && fin.utilPct > 100 ? 'red' : fin.utilPct >= 85 ? 'amber' : 'blue', sub: fin.totalBudget ? fin.utilPct + '% of budget' : 'No budget encoded yet' },
        { label: 'Available balance', value: U.pesoCompact(fin.totalAvailable), tone: fin.totalAvailable < 0 ? 'red' : 'green', sub: fin.totalBudget ? fin.availablePct + '% of budget remaining' : 'Add allotments to begin' },
        { label: 'Unliquidated', value: U.pesoCompact(fin.unliquidatedAmount), tone: fin.overdueCount ? 'red' : fin.unliquidated.length ? 'amber' : 'green', sub: fin.unliquidated.length + ' awaiting liquidation' + (fin.overdueCount ? ' · ' + fin.overdueCount + ' overdue' : '') }
      ]) +
      banner +
      '<div class="finance-overview">' +
        '<section class="card">' +
          '<div class="card-head"><div><h2 class="card-title">Budget utilization by category</h2><p class="card-sub">MOOE allotments versus recorded disbursements for FY ' + year + '.</p></div>' +
          (fin.totalBudget ? '<button class="btn btn-outline btn-sm" data-action="budget-edit-year">' + AO.icon('wallet', 15) + ' Manage allotments</button>' : '') + '</div>' +
          categoryRows(fin) +
        '</section>' +
        fundCard(fin) +
      '</div>' +
      '<section class="card" id="disb-card">' +
        '<div class="card-head"><div><h2 class="card-title">Disbursements · FY ' + year + '</h2><p class="card-sub">Every DV recorded for the year, with its current stage and liquidation deadline.</p></div><span class="pill-count">' + fin.disbAll.length + ' ' + U.plural(fin.disbAll.length, 'record') + '</span></div>' +
        '<div class="toolbar toolbar--inner">' +
          UI.filterSearch('mooe-search', 'mooeSearch', 'Search DV number, payee, particulars, or remarks…', search) +
          UI.filterSelect('mooe-cat', 'mooeCategory', catOpts, cat, 'Filter by MOOE category') +
          UI.filterSelect('mooe-stage', 'mooeStage', stageOpts, stage, 'Filter by disbursement stage') +
          '<div class="toolbar-meta">' + (fin.disbAll.length ? 'Showing ' + rows.length + ' of ' + fin.disbAll.length : '') +
          (hasFilters && fin.disbAll.length ? '<button class="link-btn" data-action="mooe-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + tableBody +
      '</section>' +
    '</div>';
  }

  AO.actions['mooe-clear'] = function () {
    AO.ui.filters.mooeSearch = '';
    AO.ui.filters.mooeCategory = 'All';
    AO.ui.filters.mooeStage = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  AO.actions['mooe-filter-stage'] = function (el) {
    AO.ui.filters.mooeStage = el.dataset.stage || 'All';
    AO.app.refresh({ preserveFocus: false });
    const card = document.getElementById('disb-card');
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  AO.actions['budget-edit-year'] = function () {
    AO.app.go('#/finance/budget');
  };

  AO.actions['budget-add'] = function (el) {
    AO.Editors.openBudget(null, { year: el.dataset.year || I.financeYear() });
  };

  /* =========================================================
     LIQUIDATION QUEUE
     ========================================================= */

  function renderLiquidation() {
    const queue = I.liquidationQueue();
    const today = U.todayISO();
    const overdue = queue.filter(function (d) { return d.overdue; });
    const soon = queue.filter(function (d) { return d.dueSoon; });
    const overdueAmt = U.sum(overdue, function (d) { return d.amount; });
    const soonAmt = U.sum(soon, function (d) { return d.amount; });
    const totalAmt = U.sum(queue, function (d) { return d.amount; });

    let note = '';
    if (overdue.length) {
      note = '<div class="note note--warn">' + AO.icon('alertTriangle', 18) + '<div><strong>' + overdue.length + ' ' + U.plural(overdue.length, 'liquidation') + ' past due' + (soon.length ? ', ' + soon.length + ' due within 7 days' : '') + '.</strong> Follow up official receipts and supporting documents from the payees, then mark each record as liquidated.</div></div>';
    } else if (soon.length) {
      note = '<div class="note note--info">' + AO.icon('clock', 18) + '<div><strong>' + soon.length + ' ' + U.plural(soon.length, 'liquidation') + ' due within the next 7 days.</strong> Prepare the liquidation documents ahead of the deadline.</div></div>';
    }

    let body;
    if (!queue.length) {
      body = '<section class="card">' + UI.empty({
        icon: 'checkCircle', title: 'All liquidated — nothing pending',
        text: 'No disbursements are waiting for liquidation. New disbursed amounts will appear here automatically with their liquidation deadlines.',
        action: '<a class="btn btn-outline btn-sm" href="#/finance/mooe">' + AO.icon('arrowRight', 15) + ' View all disbursements</a>'
      }) + '</section>';
    } else {
      body = '<section class="card"><div class="table-wrap"><table class="table">' +
        '<thead><tr><th>DV / Payee</th><th>Particulars</th><th class="th-right">Amount</th><th>Disbursed</th><th>Liquidation due</th><th class="th-actions">Actions</th></tr></thead>' +
        '<tbody>' + queue.map(function (d) {
          const dueSub = d.days === null ? 'No due date set'
            : d.days < 0 ? Math.abs(d.days) + ' ' + U.plural(Math.abs(d.days), 'day') + ' overdue'
            : d.days === 0 ? 'Due today'
            : d.days + ' ' + U.plural(d.days, 'day') + ' remaining';
          return '<tr' + (d.overdue ? ' class="tr-alert"' : d.dueSoon ? ' class="tr-warn"' : '') + '>' +
            '<td><div class="cell-stack"><button class="cell-link mono" data-action="disbursement-edit" data-id="' + esc(d.id) + '">' + esc(d.refNo || 'DV') + '</button><strong class="cell-title">' + esc(d.payee || '—') + '</strong><span class="cell-sub">' + esc(d.category || '') + ' · ' + esc(d.fundSource || 'MOOE') + '</span></div></td>' +
            '<td>' + esc(U.truncate(d.particular || '', 64)) + (d.remarks ? '<div class="cell-sub">' + esc(U.truncate(d.remarks, 50)) + '</div>' : '') + '</td>' +
            '<td class="th-right"><strong>' + U.peso(d.amount) + '</strong></td>' +
            '<td><span class="nowrap">' + esc(d.disbursedDate ? U.fmtDate(d.disbursedDate) : '—') + '</span><div class="cell-sub">DV ' + esc(d.date ? U.fmtDate(d.date) : '—') + '</div></td>' +
            '<td><div class="due-wrap">' + UI.dueLabel(d.liquidationDue) + '<div class="cell-sub">' + esc(dueSub) + '</div></div></td>' +
            '<td><div class="row-actions">' +
              '<button class="btn btn-soft btn-sm" data-action="disbursement-advance" data-id="' + esc(d.id) + '">' + AO.icon('checkCircle', 15) + ' Mark liquidated</button>' +
              UI.rowBtn('disbursement-edit', d.id, 'edit', 'Edit disbursement') +
            '</div></td>' +
          '</tr>';
        }).join('') + '</tbody></table></div></section>';
    }

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Financial Management', title: 'Liquidation Queue',
        subtitle: 'Every disbursed amount that still needs liquidation, sorted by deadline so overdue items rise to the top.',
        actions: '<button class="btn btn-primary" data-action="disbursement-new">' + AO.icon('plus', 16) + ' Record disbursement</button>'
      }) +
      tabs('liquidation') +
      UI.summaryStrip([
        { label: 'Overdue liquidations', value: String(overdue.length), tone: overdue.length ? 'red' : 'green', sub: overdue.length ? U.peso(overdueAmt) + ' past due' : 'None past due' },
        { label: 'Due within 7 days', value: String(soon.length), tone: soon.length ? 'amber' : 'green', sub: soon.length ? U.peso(soonAmt) + ' coming due' : 'Nothing due soon' },
        { label: 'Awaiting liquidation', value: String(queue.length), tone: queue.length ? 'blue' : 'green', sub: 'Disbursed, not yet liquidated' },
        { label: 'Total unliquidated amount', value: U.pesoCompact(totalAmt), tone: 'gold', sub: 'As of ' + U.fmtDate(today) }
      ]) +
      note + body +
    '</div>';
  }

  /* =========================================================
     SDO SUBMISSIONS
     ========================================================= */

  AO.actions['submission-submit'] = function (el) {
    const s = I.find(S().submissions, el.dataset.id);
    if (!s) return;
    s.submittedDate = U.todayISO();
    AO.app.commit('Marked as submitted today. Edit the record if the date or receiving unit is different.', 'success');
  };

  AO.actions['submission-unsubmit'] = function (el) {
    const s = I.find(S().submissions, el.dataset.id);
    if (!s) return;
    AO.app.confirm({
      title: 'Undo submission?', icon: 'refresh', tone: 'primary', confirmLabel: 'Mark as pending',
      message: 'Mark “' + s.title + '”' + (s.period ? ' (' + s.period + ')' : '') + ' as pending again and clear its submitted date?',
      onConfirm: function () {
        s.submittedDate = '';
        AO.app.commit('Submission reverted to pending.', 'info');
      }
    });
  };

  const SUB_STATES = ['All', 'Pending', 'Overdue', 'Due soon', 'Upcoming', 'Submitted'];

  function renderSubmissions() {
    const f = filters();
    const summary = I.submissionSummary();
    const all = S().submissions || [];
    const search = f.subSearch || '';
    const stateFilter = f.subState || 'All';
    const orderPending = { Overdue: 0, 'Due soon': 1, Upcoming: 2, 'No due date': 3 };
    let rows = summary.rows.slice().sort(function (a, b) {
      const aSub = a.state.key === 'Submitted', bSub = b.state.key === 'Submitted';
      if (aSub !== bSub) return aSub ? 1 : -1;
      if (!aSub) {
        const ao = orderPending[a.state.label] !== undefined ? orderPending[a.state.label] : 3;
        const bo = orderPending[b.state.label] !== undefined ? orderPending[b.state.label] : 3;
        if (ao !== bo) return ao - bo;
        return (a.sub.dueDate || '9999-12-31') < (b.sub.dueDate || '9999-12-31') ? -1 : 1;
      }
      const ad = a.sub.submittedDate || '', bd = b.sub.submittedDate || '';
      if (ad !== bd) return ad < bd ? 1 : -1;
      return 0;
    });
    rows = rows.filter(function (x) {
      const s = x.sub, st = x.state;
      if (stateFilter === 'Pending' && st.key === 'Submitted') return false;
      if (['Overdue', 'Due soon', 'Upcoming', 'Submitted'].indexOf(stateFilter) !== -1 && st.key !== stateFilter) return false;
      if (search && !U.matches([s.title, s.period, s.receivedBy, s.remarks, st.label].join(' '), search)) return false;
      return true;
    });
    const active = Boolean(search || stateFilter !== 'All');

    const body = !all.length
      ? UI.empty({
          icon: 'send', title: 'No SDO submissions tracked yet',
          text: 'Log the reports and documents you submit to the Schools Division Office, with due dates so deadlines never surprise you.',
          action: '<button class="btn btn-primary" data-action="submission-new">' + AO.icon('plus', 16) + ' Add first submission</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No submissions match these filters',
            text: 'Try another status or search term.',
            action: '<button class="btn btn-outline btn-sm" data-action="sub-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Report / Document</th><th>Due date</th><th>Submitted</th><th>Status</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (x) {
            const s = x.sub, st = x.state;
            const pending = st.key !== 'Submitted';
            const cls = st.key === 'Overdue' ? ' class="tr-alert"' : st.key === 'Due soon' ? ' class="tr-warn"' : '';
            return '<tr' + cls + '>' +
              '<td><div class="cell-stack"><button class="cell-link cell-title" data-action="submission-edit" data-id="' + esc(s.id) + '">' + esc(s.title) + '</button>' +
                '<span class="cell-sub">' + (s.period ? 'Period: ' + esc(s.period) : 'No period indicated') + (s.remarks ? ' · ' + esc(U.truncate(s.remarks, 70)) : '') + '</span></div></td>' +
              '<td>' + (pending ? UI.dueLabel(s.dueDate) : '<span class="muted">' + esc(s.dueDate ? U.fmtDate(s.dueDate) : '—') + '</span>') + '</td>' +
              '<td>' + (pending ? '<span class="muted">Not yet submitted</span>' : '<strong>' + esc(U.fmtDate(s.submittedDate)) + '</strong><div class="cell-sub">' + esc(s.receivedBy || 'Receiving unit not recorded') + '</div>') + '</td>' +
              '<td>' + UI.badge(st.label, st.key === 'Due soon' ? 'amber' : st.tone) + '</td>' +
              '<td><div class="row-actions row-actions--wrap">' +
                (pending
                  ? '<button class="btn btn-soft btn-sm" data-action="submission-submit" data-id="' + esc(s.id) + '">' + AO.icon('send', 14) + ' Mark submitted</button>'
                  : '<button class="btn-icon" data-action="submission-unsubmit" data-id="' + esc(s.id) + '" title="Undo submission" aria-label="Undo submission">' + AO.icon('refresh', 16) + '</button>') +
                UI.rowBtn('submission-edit', s.id, 'edit', 'Edit submission') +
                UI.rowBtn('submission-delete', s.id, 'trash', 'Delete submission', 'btn-icon--danger') +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Financial Management', title: 'SDO Submissions',
        subtitle: 'Keep track of the financial reports you file with the Schools Division Office — due dates, status, and who received them.',
        actions: '<button class="btn btn-primary" data-action="submission-new">' + AO.icon('plus', 16) + ' Add submission</button>'
      }) +
      tabs('submissions') +
      UI.summaryStrip([
        { label: 'Submitted', value: summary.submitted + ' of ' + summary.total, tone: summary.total && summary.submitted === summary.total ? 'green' : 'blue', sub: 'Reports filed with the SDO' },
        { label: 'Overdue', value: String(summary.overdue), tone: summary.overdue ? 'red' : 'green', sub: summary.overdue ? 'Past the due date and not yet filed' : 'Nothing past due' },
        { label: 'Due within 7 days', value: String(summary.dueSoon), tone: summary.dueSoon ? 'amber' : 'green', sub: 'Prepare and file soon' },
        { label: 'Upcoming', value: String(summary.upcoming), tone: 'slate', sub: 'Due later or no due date set' }
      ]) +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('sub-search', 'subSearch', 'Search report title, period, or remarks…', search) +
          UI.filterSelect('sub-state', 'subState', SUB_STATES.map(function (v) { return { value: v, label: v === 'All' ? 'All statuses' : v }; }), stateFilter, 'Filter by submission status') +
          '<div class="toolbar-meta">' + (all.length ? 'Showing ' + rows.length + ' of ' + all.length + ' submissions' : '') +
          (active && all.length ? '<button class="link-btn" data-action="sub-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + body +
      '</section>' +
    '</div>';
  }

  AO.actions['sub-clear'] = function () {
    AO.ui.filters.subSearch = '';
    AO.ui.filters.subState = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  /* =========================================================
     BUDGET ALLOTMENTS
     ========================================================= */

  function renderBudget() {
    if (!filters().financeYear) filters().financeYear = String(U.currentYear());
    const year = I.financeYear();
    const fin = I.financeSummary(year);
    const budgetByCat = {};
    fin.budgets.forEach(function (b) { budgetByCat[b.category] = b; });
    const rows = fin.rows;

    const table = !rows.length
      ? UI.empty({
          icon: 'wallet', title: 'No budget allotments for FY ' + year,
          text: 'Add the approved MOOE allotment per category. Utilization is computed automatically from recorded disbursements.',
          action: '<button class="btn btn-primary" data-action="budget-add" data-year="' + year + '">' + AO.icon('plus', 16) + ' Add first allotment</button>'
        })
      : '<div class="table-wrap"><table class="table">' +
        '<thead><tr><th>MOOE category</th><th class="th-right">Allotment</th><th class="th-right">Utilized</th><th class="th-right">Available</th><th>Utilization</th><th>Status</th><th class="th-actions">Actions</th></tr></thead>' +
        '<tbody>' + rows.map(function (r) {
          const rec = budgetByCat[r.category];
          const tone = r.over || r.noBudget ? 'red' : r.pct >= 85 ? 'amber' : 'green';
          let statusBadge;
          if (r.noBudget) statusBadge = UI.badge('No allotment', 'red');
          else if (r.over) statusBadge = UI.badge('Over budget', 'red');
          else if (r.pct >= 85) statusBadge = UI.badge('Near limit', 'amber');
          else statusBadge = UI.badge('On track', 'green');
          return '<tr' + (r.over || r.noBudget ? ' class="tr-alert"' : '') + '>' +
            '<td><strong class="cell-title">' + esc(r.category) + '</strong><div class="cell-sub">' + r.count + ' ' + U.plural(r.count, 'disbursement') + '</div></td>' +
            '<td class="th-right"><strong>' + U.peso(r.allotment) + '</strong></td>' +
            '<td class="th-right">' + U.peso(r.utilized) + '</td>' +
            '<td class="th-right"><strong class="' + (r.available < 0 ? 'neg' : '') + '">' + U.peso(r.available) + '</strong></td>' +
            '<td><div class="util-cell"><div class="util-cell-top"><span>' + (r.noBudget ? 'No allotment' : r.pct + '%') + '</span></div>' + UI.progress(Math.min(100, r.pct), tone) + '</div></td>' +
            '<td>' + statusBadge + '</td>' +
            '<td><div class="row-actions">' +
              (rec
                ? '<button class="btn btn-soft btn-sm" data-action="budget-edit" data-id="' + esc(rec.id) + '">' + AO.icon('edit', 15) + ' Edit</button>' +
                  UI.rowBtn('budget-delete', rec.id, 'trash', 'Delete allotment', 'btn-icon--danger')
                : '<button class="btn btn-soft btn-sm" data-action="budget-add-category" data-category="' + esc(r.category) + '" data-year="' + year + '">' + AO.icon('plus', 15) + ' Add allotment</button>') +
            '</div></td>' +
          '</tr>';
        }).join('') + '</tbody></table></div>';

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Financial Management', title: 'Budget Allotments',
        subtitle: 'Set the approved MOOE allocation for each category and fiscal year. Disbursements are counted against these amounts automatically.',
        actions: yearPicker('budget-year', year) + '<button class="btn btn-primary" data-action="budget-add" data-year="' + year + '">' + AO.icon('plus', 16) + ' Add allotment</button>'
      }) +
      tabs('budget') +
      UI.summaryStrip([
        { label: 'Total allotment · FY ' + year, value: U.pesoCompact(fin.totalBudget), tone: 'gold', sub: fin.budgets.length + ' ' + U.plural(fin.budgets.length, 'category', 'categories') + ' funded' },
        { label: 'Utilized', value: U.pesoCompact(fin.totalUtilized), tone: fin.totalBudget && fin.utilPct > 100 ? 'red' : fin.utilPct >= 85 ? 'amber' : 'blue', sub: fin.totalBudget ? fin.utilPct + '% of total allotment' : 'No budget encoded yet' },
        { label: 'Available', value: U.pesoCompact(fin.totalAvailable), tone: fin.totalAvailable < 0 ? 'red' : 'green', sub: 'Allotment minus utilization' },
        { label: 'Categories flagged', value: String(rows.filter(function (r) { return r.over || r.noBudget; }).length), tone: rows.some(function (r) { return r.over || r.noBudget; }) ? 'red' : 'green', sub: 'Over budget or without allotment' }
      ]) +
      '<section class="card">' +
        '<div class="card-head"><div><h2 class="card-title">Allotments by category · FY ' + year + '</h2><p class="card-sub">Tap a category to edit its allotment. Numbers update automatically from your disbursement records.</p></div><button class="btn btn-outline btn-sm" data-action="budget-add" data-year="' + year + '">' + AO.icon('plus', 15) + ' Add allotment</button></div>' +
        table +
      '</section>' +
      '<div class="tip-row"><div class="tip">' + AO.icon('info', 16) + '<span><strong>How utilization is computed:</strong> all active disbursements for the fiscal year (obligated, disbursed, liquidated, and submitted) are counted against their category. Cancelled disbursements are excluded. Review your balances by category before preparing the next budget.</span></div></div>' +
    '</div>';
  }

  AO.actions['budget-add-category'] = function (el) {
    AO.Editors.openBudget(null, { year: el.dataset.year, category: el.dataset.category });
  };

  AO.views = AO.views || {};
  AO.views.financeMooe = { render: renderMooe };
  AO.views.financeLiquidation = { render: renderLiquidation };
  AO.views.financeSubmissions = { render: renderSubmissions };
  AO.views.financeBudget = { render: renderBudget };
})();
