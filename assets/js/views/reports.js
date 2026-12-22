/* AO Desk — printable AO Situation Report */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const C = AO.Constants;
  const I = AO.Insights;
  const UI = AO.UI;

  function S() { return AO.Store.state; }
  function esc(v) { return U.esc(v); }

  function reportData() {
    const meta = S().meta;
    const today = U.todayISO();
    const year = U.currentYear();
    const files = I.filesSummary();
    const dtr = I.dtrSummary();
    const leave = I.leaveSummary();
    const benOpen = (S().benefitCases || []).filter(function (b) { return b.status !== 'Completed'; });
    const agency = I.agencySummary();
    const proc = I.procurementSummary();
    const inv = I.inventorySummary();
    const iss = I.issuanceSummary();
    const fin = I.financeSummary(year);
    const queue = I.liquidationQueue();
    const subs = I.submissionSummary();
    const tasks = I.taskSummary();
    const attn = I.buildAttention();
    return {
      meta: meta, today: today, year: year, files: files, dtr: dtr, leave: leave, benOpen: benOpen,
      agency: agency, proc: proc, inv: inv, iss: iss, fin: fin, queue: queue, subs: subs, tasks: tasks, attn: attn
    };
  }

  function kv(label, value, note) {
    return '<tr><th scope="row">' + esc(label) + '</th><td class="num">' + value + (note ? '<span class="report-cell-note">' + esc(note) + '</span>' : '') + '</td></tr>';
  }

  function summaryText(d) {
    if (!I.hasData()) {
      return 'This workspace has no encoded records yet, so the figures below are zero. Add personnel, property, and financial records in AO Desk to populate this report.';
    }
    const parts = [];
    parts.push(d.files.total + ' active personnel are tracked, with ' + d.files.complete + ' of ' + d.files.total + ' 201 files complete (' + d.files.completePct + '%).');
    parts.push(d.proc.active + ' ' + U.plural(d.proc.active, 'procurement') + ' ' + (d.proc.active === 1 ? 'is' : 'are') + ' in progress, valued at ' + U.peso(d.proc.activeValue) + ', and ' + d.inv.lowCount + ' inventory ' + U.plural(d.inv.lowCount, 'item') + ' ' + (d.inv.lowCount === 1 ? 'is' : 'are') + ' at or below the reorder point.');
    parts.push('For FY ' + d.year + ', ' + (d.fin.totalBudget ? d.fin.utilPct + '% of the ' + U.peso(d.fin.totalBudget) + ' MOOE budget has been utilized (' + U.peso(d.fin.totalUtilized) + '), with ' + U.peso(d.fin.totalAvailable) + ' available.' : 'no MOOE budget has been encoded yet.'));
    const urgent = I.attentionCount(d.attn);
    parts.push(urgent ? urgent + ' ' + U.plural(urgent, 'item') + ' ' + (urgent === 1 ? 'is' : 'are') + ' flagged for action as of the report date.' : 'No overdue or due-soon items were flagged as of the report date.');
    return parts.join(' ');
  }

  function deadlineRows(d) {
    const today = d.today, soon = U.addDays(today, 7);
    const rows = [];
    (S().tasks || []).forEach(function (t) {
      if (t.status !== 'Open' || !t.dueDate || t.dueDate > soon) return;
      rows.push({ label: t.title, module: t.module || 'General', due: t.dueDate, status: t.dueDate < today ? 'Overdue' : 'Due soon', src: 'Task' });
    });
    d.queue.forEach(function (q) {
      if (!(q.overdue || q.dueSoon)) return;
      rows.push({ label: q.refNo + ' — ' + q.payee + ' (liquidation)', module: 'Finance', due: q.liquidationDue, status: q.overdue ? 'Overdue' : 'Due soon', src: 'Liquidation' });
    });
    d.subs.rows.forEach(function (x) {
      if (x.state.key !== 'Overdue' && x.state.key !== 'Due soon') return;
      rows.push({ label: x.sub.title + (x.sub.period ? ' (' + x.sub.period + ')' : ''), module: 'Finance', due: x.sub.dueDate, status: x.state.label, src: 'SDO submission' });
    });
    (S().agencyRequests || []).forEach(function (a) {
      if (a.status === 'Completed' || !a.dueDate || a.dueDate > soon) return;
      rows.push({ label: a.agency + ' — ' + a.subject, module: 'Personnel', due: a.dueDate, status: a.dueDate < today ? 'Overdue' : 'Due soon', src: 'Agency follow-up' });
    });
    I.pendingLeaves().forEach(function (l) {
      if (!l.startDate || l.startDate > soon) return;
      rows.push({ label: I.employeeName(l.employeeId) + ' — ' + l.leaveType + ' (' + l.status + ')', module: 'Personnel', due: l.startDate, status: l.startDate < today ? 'Overdue' : 'Due soon', src: 'Leave application' });
    });
    return rows.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });
  }

  function readinessClass(status) {
    return status === 'Overdue' ? 'red' : status === 'Due soon' ? 'amber' : 'slate';
  }

  function render() {
    const d = reportData();
    const m = d.meta;
    const schoolName = m.schoolName || 'School / Office Name';
    const division = m.division || 'Schools Division Office';
    const longNow = U.fmtDateLong(d.today);
    const t = d.tasks;
    const queue = d.queue;
    const activeProcs = (S().procurements || []).filter(function (p) { return p.stage !== 'Completed'; }).sort(function (a, b) {
      return (a.targetDate || '9999-12-31') < (b.targetDate || '9999-12-31') ? -1 : 1;
    });
    const deadlines = deadlineRows(d);

    /* Staff summary table rows */
    const personnelRows = [
      kv('Active personnel', d.files.total),
      kv('201 files complete', d.files.complete + ' of ' + d.files.total + ' (' + d.files.completePct + '%)'),
      kv('Personnel with incomplete 201 files', d.files.incomplete),
      kv('Open 201 file requirements', d.files.openRequirements),
      kv('DTRs submitted for ' + U.monthLabel(d.dtr.month), d.dtr.submittedThisMonth + ' of ' + d.dtr.active + ' employees'),
      kv('Leave applications awaiting action', d.leave.pending.length),
      kv('Approved leave days (all recorded)', d.leave.approvedDays),
      kv('Open benefit cases', d.benOpen.length, d.benOpen.length ? d.benOpen.map(function (b) { return b.type; }).join(', ') : ''),
      kv('Open agency requests', d.agency.open, d.agency.overdue ? d.agency.overdue + ' overdue' : 'none overdue')
    ];

    const propertyRows = [
      kv('Active procurements', d.proc.active, U.peso(d.proc.activeValue) + ' total value'),
      kv('Deliveries awaiting inspection', d.proc.delivered),
      kv('Completed procurements', d.proc.completed),
      kv('Inventory items tracked', d.inv.total, d.inv.consumables + ' consumables · ' + d.inv.equipment + ' equipment'),
      kv('Items at or below reorder point', d.inv.lowCount, d.inv.outCount ? d.inv.outCount + ' out of stock' : 'none out of stock'),
      kv('Total inventory stock value', U.peso(d.inv.stockValue)),
      kv('Issuances recorded', d.iss.total, d.iss.thisMonth + ' this month · ' + d.iss.quantity + ' total quantity')
    ];

    const financeRows = [
      kv('Total MOOE allotment, FY ' + d.year, U.peso(d.fin.totalBudget)),
      kv('Utilized', U.peso(d.fin.totalUtilized), d.fin.totalBudget ? d.fin.utilPct + '% of allotment' : ''),
      kv('Available balance', U.peso(d.fin.totalAvailable), d.fin.totalBudget ? d.fin.availablePct + '% remaining' : ''),
      kv('Unliquidated disbursements', queue.length + ' ' + U.plural(queue.length, 'record'), U.peso(d.fin.unliquidatedAmount) + (queue.filter(function (q) { return q.overdue; }).length ? ' · ' + queue.filter(function (q) { return q.overdue; }).length + ' overdue' : '')),
      kv('SDO submissions submitted', d.subs.submitted + ' of ' + d.subs.total),
      kv('SDO submissions overdue', d.subs.overdue)
    ];

    const deadlineHtml = deadlines.length
      ? '<table class="report-table report-table--compact"><thead><tr><th style="width:34px">#</th><th>Action / Item</th><th>Type</th><th>Module</th><th>Due date</th><th>Status</th></tr></thead><tbody>' +
        deadlines.map(function (r, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.label) + '</td><td>' + esc(r.src) + '</td><td>' + esc(r.module) + '</td><td class="nowrap">' + esc(U.fmtDate(r.due)) + '</td><td><span class="badge badge--' + readinessClass(r.status) + '">' + esc(r.status) + '</span></td></tr>';
        }).join('') + '</tbody></table>'
      : '<p class="report-none">No overdue or due-soon tasks, liquidations, submissions, follow-ups, or leave applications as of the report date.</p>';

    const budgetTable = d.fin.rows.length
      ? '<table class="report-table report-table--compact"><thead><tr><th>MOOE category</th><th class="num">Allotment</th><th class="num">Utilized</th><th class="num">Available</th><th class="num">Utilization</th></tr></thead><tbody>' +
        d.fin.rows.map(function (r) {
          return '<tr><td>' + esc(r.category) + (r.over ? ' <span class="report-flag">OVER BUDGET</span>' : r.noBudget ? ' <span class="report-flag">NO ALLOTMENT</span>' : '') + '</td><td class="num">' + U.peso(r.allotment) + '</td><td class="num">' + U.peso(r.utilized) + '</td><td class="num' + (r.available < 0 ? ' neg' : '') + '">' + U.peso(r.available) + '</td><td class="num">' + (r.noBudget ? '—' : r.pct + '%') + '</td></tr>';
        }).join('') + '</tbody></table>'
      : '<p class="report-none">No budget allotments or disbursements recorded for FY ' + d.year + '.</p>';

    const procTable = activeProcs.length
      ? '<table class="report-table report-table--compact"><thead><tr><th>PR no.</th><th>Procurement</th><th>Stage</th><th class="num">Amount</th><th>Target date</th></tr></thead><tbody>' +
        activeProcs.map(function (p) {
          return '<tr><td class="nowrap"><strong>' + esc(p.prNo) + '</strong></td><td>' + esc(p.title) + (p.sipRef ? '<span class="report-cell-note">' + esc(p.sipRef) + '</span>' : '') + '</td><td>' + esc(p.stage) + '</td><td class="num">' + (U.num(p.amount) ? U.peso(p.amount) : '—') + '</td><td class="nowrap">' + esc(p.targetDate ? U.fmtDate(p.targetDate) : '—') + '</td></tr>';
        }).join('') + '</tbody></table>'
      : '<p class="report-none">No active procurements in progress.</p>';

    const queueTable = queue.length
      ? '<table class="report-table report-table--compact"><thead><tr><th>DV no.</th><th>Payee</th><th class="num">Amount</th><th>Disbursed</th><th>Liquidation due</th><th>Standing</th></tr></thead><tbody>' +
        queue.map(function (q) {
          const standing = q.overdue ? Math.abs(q.days) + ' days overdue' : q.days === 0 ? 'Due today' : q.days + ' days remaining';
          return '<tr><td class="nowrap"><strong>' + esc(q.refNo) + '</strong></td><td>' + esc(q.payee) + '</td><td class="num">' + U.peso(q.amount) + '</td><td class="nowrap">' + esc(q.disbursedDate ? U.fmtDate(q.disbursedDate) : '—') + '</td><td class="nowrap">' + esc(q.liquidationDue ? U.fmtDate(q.liquidationDue) : 'Not set') + '</td><td><span class="badge badge--' + (q.overdue ? 'red' : q.dueSoon ? 'amber' : 'slate') + '">' + esc(standing) + '</span></td></tr>';
        }).join('') + '</tbody></table>'
      : '<p class="report-none">No disbursements are awaiting liquidation.</p>';

    return '<div class="view reports-view">' +
      '<div class="no-print">' +
        UI.pageHead({
          eyebrow: 'Workspace', title: 'AO Situation Report',
          subtitle: 'A printable snapshot of personnel, property, and financial operations for the School Head and the Schools Division Office.',
          actions: '<button class="btn btn-outline" data-action="export-report-csv">' + AO.icon('download', 16) + ' Export summary CSV</button><button class="btn btn-primary" data-action="print-report">' + AO.icon('printer', 16) + ' Print report</button>'
        }) +
        '<div class="report-hint">' + AO.icon('info', 15) + ' Tip: In the print dialog, choose A4 or Letter, enable “Background graphics” for the best look, and disable headers and footers.</div>' +
      '</div>' +
      '<article class="report-sheet" id="report-sheet" aria-label="Administrative Situation Report">' +
        '<header class="report-head">' +
          '<div class="report-topline"><span>Republic of the Philippines</span><span>Department of Education</span></div>' +
          '<div class="report-org"><span>' + esc(division) + '</span><span>' + esc([m.district, m.schoolId ? 'School ID ' + m.schoolId : ''].filter(Boolean).join(' · ') || 'Administrative Office') + '</span><strong>' + esc(schoolName) + '</strong></div>' +
          '<div class="report-title"><h1>Administrative Situation Report</h1><p>Office of the Administrative Officer · As of ' + esc(longNow) + '</p></div>' +
        '</header>' +
        '<div class="report-meta">' +
          '<div><span>School year</span><strong>' + esc(m.schoolYear || '—') + '</strong></div>' +
          '<div><span>Prepared by</span><strong>' + esc(m.aoName || 'Administrative Officer') + '</strong><small>' + esc(m.aoTitle || '') + '</small></div>' +
          '<div><span>Report date</span><strong>' + esc(U.fmtDate(d.today)) + '</strong><small>Generated locally from AO Desk</small></div>' +
        '</div>' +
        '<section class="report-exec"><h2>Executive Summary</h2><p>' + esc(summaryText(d)) + '</p></section>' +
        '<div class="report-stats">' +
          '<div><span>Personnel</span><strong>' + d.files.complete + '/' + d.files.total + '</strong><small>201 files complete</small></div>' +
          '<div><span>Procurement</span><strong>' + U.pesoCompact(d.proc.activeValue) + '</strong><small>' + d.proc.active + ' active · ' + d.inv.lowCount + ' low stock</small></div>' +
          '<div><span>MOOE utilization</span><strong>' + (d.fin.totalBudget ? d.fin.utilPct + '%' : '—') + '</strong><small>' + U.pesoCompact(d.fin.totalBudget) + ' budget</small></div>' +
          '<div><span>Deadlines</span><strong>' + t.open + ' open</strong><small>' + t.overdue + ' overdue · ' + deadlineRows(d).length + ' need action</small></div>' +
        '</div>' +

        '<section class="report-section">' +
          '<h2><span>I.</span> Personnel Administration</h2>' +
          '<table class="report-table report-table--kv"><tbody>' + personnelRows.join('') + '</tbody></table>' +
        '</section>' +

        '<section class="report-section">' +
          '<h2><span>II.</span> Property &amp; Supply Management</h2>' +
          '<table class="report-table report-table--kv"><tbody>' + propertyRows.join('') + '</tbody></table>' +
          '<h3>Active procurement pipeline</h3>' + procTable +
        '</section>' +

        '<section class="report-section">' +
          '<h2><span>III.</span> Financial Management</h2>' +
          '<table class="report-table report-table--kv"><tbody>' + financeRows.join('') + '</tbody></table>' +
          '<h3>Budget utilization by MOOE category · FY ' + d.year + '</h3>' + budgetTable +
          '<h3>Unliquidated disbursements</h3>' + queueTable +
        '</section>' +

        '<section class="report-section">' +
          '<h2><span>IV.</span> Priority Actions &amp; Deadlines</h2>' + deadlineHtml +
        '</section>' +

        '<section class="report-section report-cert">' +
          '<h2><span>V.</span> Certification</h2>' +
          '<p>I hereby certify that the foregoing report is a true and correct summary of the administrative records maintained in this office as of the date indicated, based on the records encoded in AO Desk. Figures shall be verified against the official books, registries, and reports on file before submission to the Schools Division Office.</p>' +
          '<div class="report-signs">' +
            '<div><span>Prepared and submitted by:</span><strong>' + esc(m.aoName || '_________________________') + '</strong><small>' + esc(m.aoTitle || 'Administrative Officer') + '</small></div>' +
            '<div><span>Noted by:</span><strong>_________________________</strong><small>School Head / Principal</small></div>' +
          '</div>' +
        '</section>' +

        '<footer class="report-foot">' +
          '<span>AO Desk v' + AO.version + ' · Generated ' + esc(U.fmtDateLong(d.today)) + '</span>' +
          '<span>Local workspace report — verify figures with official records before submission.</span>' +
        '</footer>' +
      '</article>' +
    '</div>';
  }

  AO.actions['print-report'] = function () { window.print(); };

  AO.actions['export-report-csv'] = function () {
    const d = reportData();
    const rows = [];
    rows.push(['AO Desk — Administrative Situation Report']);
    rows.push(['School', d.meta.schoolName || '']);
    rows.push(['Division', d.meta.division || '']);
    rows.push(['As of', d.today]);
    rows.push([]);
    rows.push(['Section', 'Indicator', 'Value', 'Detail']);
    function add(sec, ind, val, detail) { rows.push([sec, ind, val, detail || '']); }
    add('Personnel', 'Active personnel', d.files.total);
    add('Personnel', '201 files complete', d.files.complete, d.files.completePct + '%');
    add('Personnel', 'Incomplete 201 files', d.files.incomplete);
    add('Personnel', 'Open 201 requirements', d.files.openRequirements);
    add('Personnel', 'DTR submitted this month', d.dtr.submittedThisMonth, 'of ' + d.dtr.active + ' employees');
    add('Personnel', 'Leave applications awaiting action', d.leave.pending.length);
    add('Personnel', 'Approved leave days', d.leave.approvedDays);
    add('Personnel', 'Open benefit cases', d.benOpen.length);
    add('Personnel', 'Open agency requests', d.agency.open, d.agency.overdue + ' overdue');
    add('Property & Supply', 'Active procurements', d.proc.active, 'Value: ' + U.peso(d.proc.activeValue));
    add('Property & Supply', 'Deliveries awaiting inspection', d.proc.delivered);
    add('Property & Supply', 'Inventory items tracked', d.inv.total);
    add('Property & Supply', 'Items at or below reorder point', d.inv.lowCount, d.inv.outCount + ' out of stock');
    add('Property & Supply', 'Total stock value', U.peso(d.inv.stockValue));
    add('Property & Supply', 'Issuances recorded', d.iss.total, d.iss.quantity + ' total quantity');
    add('Finance', 'Total MOOE allotment FY ' + d.year, U.peso(d.fin.totalBudget));
    add('Finance', 'Utilized', U.peso(d.fin.totalUtilized), d.fin.utilPct + '%');
    add('Finance', 'Available', U.peso(d.fin.totalAvailable));
    add('Finance', 'Unliquidated amount', U.peso(d.fin.unliquidatedAmount), d.queue.length + ' records');
    add('Finance', 'SDO submissions submitted', d.subs.submitted, 'of ' + d.subs.total);
    add('Finance', 'SDO submissions overdue', d.subs.overdue);
    rows.push([]);
    rows.push(['MOOE category', 'Allotment', 'Utilized', 'Available', 'Utilization %']);
    d.fin.rows.forEach(function (r) { rows.push([r.category, r.allotment, r.utilized, r.available, r.noBudget ? '' : r.pct]); });
    rows.push([]);
    rows.push(['Priority actions', 'Type', 'Module', 'Due date', 'Status']);
    deadlineRows(d).forEach(function (r) { rows.push([r.label, r.src, r.module, r.due, r.status]); });
    const blob = new Blob([U.makeCSV(rows[0], rows.slice(1))], { type: 'text/csv;charset=utf-8;' });
    U.downloadBlob('ao-desk-situation-report-' + d.today + '.csv', blob);
    AO.app.toast('Situation report summary exported as CSV.', 'success');
  };

  AO.views = AO.views || {};
  AO.views.reports = { render: render };
})();
