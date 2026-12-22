/* AO Desk — personnel administration views */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const C = AO.Constants;
  const I = AO.Insights;
  const UI = AO.UI;
  const F = AO.Form;

  function S() { return AO.Store.state; }
  function esc(v) { return U.esc(v); }
  function filters() { return AO.ui.filters; }

  const TAB_DEFS = [
    { key: 'files', route: '#/personnel/files', label: '201 Files', icon: 'folderCheck' },
    { key: 'dtr', route: '#/personnel/dtr', label: 'DTR', icon: 'clock' },
    { key: 'leave', route: '#/personnel/leave', label: 'Leave', icon: 'userCheck' },
    { key: 'benefits', route: '#/personnel/benefits', label: 'Benefits', icon: 'heart' },
    { key: 'agencies', route: '#/personnel/agencies', label: 'Agency Liaison', icon: 'building' }
  ];

  function tabCounts() {
    const files = I.filesSummary();
    const dtr = I.dtrSummary();
    const leave = I.leaveSummary();
    const ben = (S().benefitCases || []).filter(function (b) { return b.status !== 'Completed'; }).length;
    const ag = I.agencySummary();
    return {
      files: files.incomplete,
      dtr: dtr.forSignature + dtr.forConsolidation,
      leave: leave.pending.length,
      benefits: ben,
      agencies: ag.open
    };
  }

  function tabs(active) {
    const counts = tabCounts();
    return '<nav class="tabs" aria-label="Personnel sections">' + TAB_DEFS.map(function (t) {
      const n = counts[t.key];
      return '<a class="tab' + (t.key === active ? ' is-active' : '') + '" href="' + t.route + '"' + (t.key === active ? ' aria-current="page"' : '') + '>' +
        AO.icon(t.icon, 17) + '<span>' + t.label + '</span>' + (n ? '<span class="tab-badge">' + n + '</span>' : '') +
      '</a>';
    }).join('') + '</nav>';
  }

  function page(title, subtitle, active, actions) {
    return UI.pageHead({
      eyebrow: 'Personnel Administration', title: title, subtitle: subtitle,
      actions: (actions || '') + ''
    }) + tabs(active);
  }

  /* =========================================================
     201 FILES
     ========================================================= */

  AO.Editors.openDocs = function (id, opts) {
    const emp = I.employee(id);
    if (!emp) return;
    const o = opts || {};
    const stats = I.fileStats(emp);
    const docs = emp.docs || {};
    const rows = C.DOCS.map(function (d) {
      const v = docs[d.key];
      const state = v === true ? 'complete' : v === 'na' ? 'na' : 'missing';
      const label = state === 'complete' ? 'Complete' : state === 'na' ? 'N/A' : 'Missing';
      const seg = [['complete', 'Complete'], ['missing', 'Missing'], ['na', 'N/A']].map(function (pair) {
        const on = state === pair[0];
        return '<button type="button" class="seg-btn seg-btn--' + pair[0] + (on ? ' is-active' : '') + '" data-action="doc-set" data-id="' + esc(emp.id) + '" data-key="' + esc(d.key) + '" data-value="' + pair[0] + '" aria-pressed="' + on + '">' + pair[1] + '</button>';
      }).join('');
      return '<div class="doc-row doc-row--' + state + '">' +
        '<div class="doc-main"><span class="doc-status-dot"></span><span class="doc-name">' + esc(d.label) + '</span>' +
        (d.key === 'other' ? '<span class="doc-hint-inline">Use N/A if not applicable.</span>' : '') + '</div>' +
        '<div class="seg" role="group" aria-label="' + esc(d.label) + ' status">' + seg + '</div>' +
      '</div>';
    }).join('');

    const progressTone = stats.pct === 100 ? 'green' : stats.pct >= 70 ? 'amber' : 'red';
    const body = '<div class="doc-modal">' +
      '<div class="doc-head">' +
        '<div class="doc-person">' + UI.avatar(emp.name, { large: true }) + '<div><strong>' + esc(emp.name) + '</strong><span>' + esc(emp.position || '') + (emp.empNo ? ' · ' + esc(emp.empNo) : '') + '</span><small>' + esc(emp.employmentStatus || '') + (emp.dateHired ? ' · Hired ' + esc(U.fmtDate(emp.dateHired)) : '') + '</small></div></div>' +
        '<div class="doc-stat doc-stat--' + progressTone + '"><strong>' + stats.pct + '%</strong><span>' + stats.done + ' of ' + stats.required + ' required docs</span></div>' +
      '</div>' +
      UI.progress(stats.pct, progressTone) +
      (stats.complete
        ? '<div class="doc-complete">' + AO.icon('checkCircle', 17) + '<span>All required 201 file documents are complete.</span></div>'
        : '<div class="doc-open-note">' + AO.icon('alertCircle', 17) + '<span><strong>' + stats.missing.length + ' missing:</strong> ' + esc(stats.missing.join(', ')) + '</span></div>') +
      '<div class="doc-head-actions">' +
        '<button type="button" class="btn btn-soft btn-sm" data-action="docs-all-complete" data-id="' + esc(emp.id) + '">' + AO.icon('checkCircle', 15) + ' Mark all required complete</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="employee-edit" data-id="' + esc(emp.id) + '">' + AO.icon('edit', 15) + ' Edit employee details</button>' +
      '</div>' +
      '<div class="doc-list">' + rows + '</div>' +
      '<p class="doc-note">' + AO.icon('info', 14) + ' Progress counts complete items against required items. Mark N/A for documents that do not apply (for example, a PRC license for non-teaching staff).</p>' +
    '</div>';

    const prevBody = document.querySelector('.modal-body');
    const scrollTop = (o.keepScroll && prevBody) ? prevBody.scrollTop : 0;
    AO.app.modal({
      title: '201 file checklist',
      subtitle: 'Tick off requirements as they are filed. Changes save automatically.',
      size: 'lg', form: false, body: body, silent: !!o.keepScroll,
      footerHtml: '<button type="button" class="btn btn-primary" data-action="modal-close">Done</button>',
      onMount: function () {
        const b = document.querySelector('.modal-body');
        if (b && scrollTop) b.scrollTop = scrollTop;
      }
    });
  };

  AO.actions['docs-open'] = function (el) { AO.Editors.openDocs(el.dataset.id); };

  AO.actions['doc-set'] = function (el) {
    const emp = I.employee(el.dataset.id);
    if (!emp) return;
    if (!emp.docs || typeof emp.docs !== 'object') emp.docs = {};
    const v = el.dataset.value;
    emp.docs[el.dataset.key] = v === 'complete' ? true : v === 'na' ? 'na' : false;
    AO.Store.save();
    AO.app.refresh({ preserveFocus: false });
    AO.Editors.openDocs(emp.id, { keepScroll: true });
  };

  AO.actions['docs-all-complete'] = function (el) {
    const emp = I.employee(el.dataset.id);
    if (!emp) return;
    if (!emp.docs || typeof emp.docs !== 'object') emp.docs = {};
    C.DOC_KEYS.forEach(function (k) {
      if (emp.docs[k] === 'na') return;
      emp.docs[k] = true;
    });
    AO.Store.save();
    AO.app.refresh({ preserveFocus: false });
    AO.Editors.openDocs(emp.id, { keepScroll: true });
    AO.app.toast('All required documents marked complete for ' + emp.name + '.', 'success');
  };

  function renderFiles() {
    const f = filters();
    const summary = I.filesSummary();
    const search = f.filesSearch || '';
    const status = f.filesFilter || 'All';
    let rows = summary.rows.slice().sort(function (a, b) {
      if (a.stats.complete !== b.stats.complete) return a.stats.complete ? 1 : -1;
      if (a.stats.pct !== b.stats.pct) return a.stats.pct - b.stats.pct;
      return U.byName(a.employee.name, b.employee.name);
    });
    rows = rows.filter(function (r) {
      const e = r.employee;
      if (status === 'Complete' && !r.stats.complete) return false;
      if (status === 'Incomplete' && r.stats.complete) return false;
      if (search && !U.matches([e.name, e.position, e.empNo, e.employmentStatus, e.notes].join(' '), search)) return false;
      return true;
    });

    const filtered = search || status !== 'All';
    const body = !summary.total
      ? UI.empty({
          icon: 'folderCheck', title: 'No personnel records yet',
          text: 'Add employees to start tracking their 201 file requirements in one checklist.',
          action: '<button class="btn btn-primary" data-action="employee-new">' + AO.icon('plus', 16) + ' Add first employee</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No personnel match these filters',
            text: 'Try a different name, position, or status.',
            action: '<button class="btn btn-outline btn-sm" data-action="files-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Employee</th><th>Employment</th><th>201 file progress</th><th>Missing requirements</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (r) {
            const e = r.employee, st = r.stats;
            const tone = st.pct === 100 ? 'green' : st.pct >= 70 ? 'amber' : 'red';
            const missingHtml = st.missing.length
              ? '<div class="missing-wrap">' + st.missing.slice(0, 2).map(function (m) { return '<span class="missing-chip">' + esc(m) + '</span>'; }).join('') +
                (st.missing.length > 2 ? '<span class="missing-more">+' + (st.missing.length - 2) + ' more</span>' : '') + '</div>'
              : '<span class="all-clear">' + AO.icon('checkCircle', 15) + 'All complete</span>';
            const empTone = e.employmentStatus === 'Permanent' ? 'green' : e.employmentStatus === 'Separated' ? 'slate' : 'blue';
            return '<tr>' +
              '<td><div class="person-cell">' + UI.avatar(e.name) + '<div><button class="cell-link" data-action="docs-open" data-id="' + esc(e.id) + '">' + esc(e.name) + '</button><div class="cell-sub">' + (e.empNo ? esc(e.empNo) + ' · ' : '') + esc(e.position || '—') + '</div></div></div></td>' +
              '<td>' + UI.badge(e.employmentStatus || '—', empTone) + (e.dateHired ? '<div class="cell-sub">Hired ' + esc(U.fmtDate(e.dateHired)) + '</div>' : '') + '</td>' +
              '<td><div class="file-progress"><div class="file-progress-top"><strong>' + st.pct + '%</strong><span>' + st.done + '/' + st.required + ' docs' + (st.na ? ' · ' + st.na + ' N/A' : '') + '</span></div>' + UI.progress(st.pct, tone) + '</div></td>' +
              '<td>' + missingHtml + '</td>' +
              '<td><div class="row-actions">' +
                '<button class="btn btn-soft btn-sm" data-action="docs-open" data-id="' + esc(e.id) + '">' + AO.icon('folderCheck', 15) + ' Checklist</button>' +
                UI.rowBtn('employee-edit', e.id, 'edit', 'Edit employee') +
                UI.rowBtn('employee-delete', e.id, 'trash', 'Delete employee', 'btn-icon--danger') +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Personnel Administration', title: '201 Files',
        subtitle: 'Track every employee’s personnel records and see at a glance who still needs to complete requirements.',
        actions: '<button class="btn btn-primary" data-action="employee-new">' + AO.icon('plus', 16) + ' Add employee</button>'
      }) +
      tabs('files') +
      UI.summaryStrip([
        { label: 'Active personnel', value: String(summary.total) },
        { label: '201 files complete', value: summary.complete + ' of ' + summary.total, sub: summary.completePct + '% complete', tone: summary.completePct === 100 && summary.total ? 'green' : 'blue' },
        { label: 'Incomplete files', value: String(summary.incomplete), tone: summary.incomplete ? 'amber' : 'green' },
        { label: 'Open requirements', value: String(summary.openRequirements), tone: summary.openRequirements ? 'amber' : 'green' }
      ]) +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('files-search', 'filesSearch', 'Search name, position, or employee number…', search) +
          UI.filterSelect('files-status', 'filesFilter', [
            { value: 'All', label: 'All employees' },
            { value: 'Incomplete', label: 'With missing requirements' },
            { value: 'Complete', label: '201 file complete' }
          ], status, 'Filter by 201 file status') +
          '<div class="toolbar-meta">' + (summary.total ? 'Showing ' + rows.length + ' of ' + summary.total + ' employees' : '') +
          (filtered ? '<button class="link-btn" data-action="files-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' +
        body +
      '</section>' +
    '</div>';
  }

  AO.actions['files-clear'] = function () {
    AO.ui.filters.filesSearch = '';
    AO.ui.filters.filesFilter = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  /* =========================================================
     DTR
     ========================================================= */

  function nextDtrStatus(status) {
    if (status === 'For Consolidation') return 'For Signature';
    if (status === 'For Signature') return 'Submitted';
    return null;
  }

  AO.actions['dtr-advance'] = function (el) {
    const rec = I.find(S().dtr, el.dataset.id);
    if (!rec) return;
    const next = nextDtrStatus(rec.status);
    if (!next) return;
    rec.status = next;
    const msg = next === 'Submitted' ? 'DTR marked as submitted.' : 'DTR moved to “For Signature”.';
    AO.app.commit(msg, 'success');
  };

  function dtrMonthOptions() {
    const set = {};
    set[U.currentMonth()] = true;
    (S().dtr || []).forEach(function (r) { if (r.month) set[r.month] = true; });
    const opts = Object.keys(set).sort().reverse().map(function (m) { return { value: m, label: U.monthLabel(m) }; });
    opts.push({ value: 'all', label: 'All months' });
    return opts;
  }

  function renderDtr() {
    const f = filters();
    if (f.dtrMonth === undefined) f.dtrMonth = U.currentMonth();
    if (f.dtrStatus === undefined) f.dtrStatus = 'All';
    const month = f.dtrMonth || U.currentMonth();
    const statusFilter = f.dtrStatus || 'All';
    const search = f.dtrSearch || '';
    const active = I.activeEmployees();
    const all = S().dtr || [];
    const monthRecs = all.filter(function (r) { return month === 'all' || r.month === month; });
    const covered = {};
    monthRecs.forEach(function (r) { covered[r.employeeId] = true; });
    const submittedEmps = active.filter(function (e) { return covered[e.id] && monthRecs.some(function (r) { return r.employeeId === e.id && r.status === 'Submitted'; }); }).length;
    const forSig = monthRecs.filter(function (r) { return r.status === 'For Signature'; }).length;
    const forCons = monthRecs.filter(function (r) { return r.status === 'For Consolidation'; }).length;
    const noEntry = Math.max(0, active.filter(function (e) { return !covered[e.id]; }).length);

    let rows = monthRecs.slice().sort(function (a, b) {
      const am = a.month || '', bm = b.month || '';
      if (am !== bm) return am < bm ? 1 : -1;
      return U.byName(I.employeeName(a.employeeId), I.employeeName(b.employeeId));
    });
    rows = rows.filter(function (r) {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      const e = I.employee(r.employeeId);
      if (search && !U.matches([I.employeeName(r.employeeId), e ? e.position : '', r.remarks, r.month, r.status].join(' '), search)) return false;
      return true;
    });

    const hasFilters = search || statusFilter !== 'All';
    const body = !all.length
      ? UI.empty({
          icon: 'clock', title: 'No DTR records yet',
          text: 'Add a monthly DTR summary for each employee, then move it from consolidation to signature to submitted.',
          action: '<button class="btn btn-primary" data-action="dtr-new">' + AO.icon('plus', 16) + ' Add first DTR record</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No DTR records match these filters',
            text: 'Try another month, status, or employee name.',
            action: '<button class="btn btn-outline btn-sm" data-action="dtr-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Employee</th><th>Month</th><th>Days worked</th><th>Tardiness / undertime</th><th>Absences / leave</th><th>Status</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (r) {
            const e = I.employee(r.employeeId);
            const next = nextDtrStatus(r.status);
            const nextLabel = next === 'For Signature' ? 'To signature' : next === 'Submitted' ? 'Mark submitted' : '';
            return '<tr>' +
              '<td><div class="person-cell">' + UI.avatar(e ? e.name : '?', { small: true }) + '<div><button class="cell-link" data-action="dtr-edit" data-id="' + esc(r.id) + '">' + esc(e ? e.name : 'Unassigned') + '</button><div class="cell-sub">' + esc(e && e.position ? e.position : 'Employee record removed') + '</div></div></div></td>' +
              '<td><strong>' + esc(U.monthLabel(r.month)) + '</strong>' + (r.remarks ? '<div class="cell-sub cell-sub--clamp">' + esc(U.truncate(r.remarks, 44)) + '</div>' : '') + '</td>' +
              '<td><strong>' + U.num(r.daysWorked) + '</strong> <span class="muted">days</span></td>' +
              '<td>' + (U.num(r.tardiness) || U.num(r.undertime) ? '<span>Tardiness ' + U.num(r.tardiness) + 'm</span><div class="cell-sub">Undertime ' + U.num(r.undertime) + 'm</div>' : '<span class="muted">None</span>') + '</td>' +
              '<td><span>' + U.num(r.absences) + ' absent</span><div class="cell-sub">' + U.num(r.leaveDays) + ' leave ' + U.plural(U.num(r.leaveDays), 'day') + '</div></td>' +
              '<td>' + UI.status(r.status) + '</td>' +
              '<td><div class="row-actions">' +
                (next ? '<button class="btn btn-soft btn-sm" data-action="dtr-advance" data-id="' + esc(r.id) + '">' + AO.icon('arrowRight', 15) + ' ' + nextLabel + '</button>' : '') +
                UI.rowBtn('dtr-edit', r.id, 'edit', 'Edit DTR record') +
                UI.rowBtn('dtr-delete', r.id, 'trash', 'Delete DTR record', 'btn-icon--danger') +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Personnel Administration', title: 'Daily Time Records',
        subtitle: 'Consolidate monthly DTRs, monitor tardiness and absences, and track each record until it is submitted.',
        actions: '<button class="btn btn-primary" data-action="dtr-new">' + AO.icon('plus', 16) + ' Add DTR record</button>'
      }) +
      tabs('dtr') +
      UI.summaryStrip([
        { label: month === 'all' ? 'Submitted (any month)' : 'Submitted · ' + U.monthLabel(month, true), value: submittedEmps + ' of ' + active.length, sub: 'employees with a submitted DTR', tone: active.length && submittedEmps === active.length ? 'green' : 'blue' },
        { label: 'For signature', value: String(forSig), tone: forSig ? 'amber' : 'green' },
        { label: 'For consolidation', value: String(forCons), tone: forCons ? 'amber' : 'green' },
        { label: month === 'all' ? 'No DTR on file' : 'No entry for month', value: String(noEntry), tone: noEntry ? 'amber' : 'green' }
      ]) +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('dtr-search', 'dtrSearch', 'Search employee, remarks, or status…', search) +
          UI.filterSelect('dtr-month', 'dtrMonth', dtrMonthOptions(), month, 'Filter by month') +
          UI.filterSelect('dtr-status', 'dtrStatus', ['All', 'For Consolidation', 'For Signature', 'Submitted'], statusFilter, 'Filter by DTR status') +
          '<div class="toolbar-meta">' + (all.length ? 'Showing ' + rows.length + ' of ' + all.length + ' records' : '') +
          (hasFilters && all.length ? '<button class="link-btn" data-action="dtr-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + body +
      '</section>' +
    '</div>';
  }

  AO.actions['dtr-clear'] = function () {
    AO.ui.filters.dtrSearch = '';
    AO.ui.filters.dtrStatus = 'All';
    AO.ui.filters.dtrMonth = U.currentMonth();
    AO.app.refresh({ preserveFocus: false });
  };

  /* =========================================================
     LEAVE
     ========================================================= */

  const LEAVE_FILTERS = ['All', 'Pending', 'Draft', 'Filed', 'For Action', 'Approved', 'Disapproved', 'Cancelled'];

  AO.actions['leave-approve'] = function (el) {
    const lv = I.find(S().leaves, el.dataset.id);
    if (!lv) return;
    lv.status = 'Approved';
    AO.app.commit(lv.leaveType + ' approved for ' + I.employeeName(lv.employeeId) + '.', 'success');
  };

  AO.actions['leave-disapprove'] = function (el) {
    const lv = I.find(S().leaves, el.dataset.id);
    if (!lv) return;
    lv.status = 'Disapproved';
    AO.app.commit(lv.leaveType + ' marked as disapproved for ' + I.employeeName(lv.employeeId) + '.', 'info');
  };

  function leavePeriod(lv) {
    return '<div class="date-range"><span>' + esc(U.fmtDate(lv.startDate)) + '</span>' + AO.icon('arrowRight', 12) + '<span>' + esc(U.fmtDate(lv.endDate)) + '</span></div>' +
      '<div class="cell-sub">' + U.num(lv.days) + ' ' + U.plural(U.num(lv.days), 'day') + ' · ' + esc(lv.payType || 'With Pay') + '</div>';
  }

  function renderLeave() {
    const f = filters();
    const summary = I.leaveSummary();
    const search = f.leaveSearch || '';
    const statusFilter = f.leaveStatus || 'All';
    const pendingSet = C.LEAVE_PENDING;
    let rows = (S().leaves || []).slice().sort(function (a, b) {
      const ap = pendingSet.indexOf(a.status) !== -1 ? 0 : 1;
      const bp = pendingSet.indexOf(b.status) !== -1 ? 0 : 1;
      if (ap !== bp) return ap - bp;
      const ad = a.startDate || '', bd = b.startDate || '';
      if (ad !== bd) return ad < bd ? 1 : -1;
      return U.byName(I.employeeName(a.employeeId), I.employeeName(b.employeeId));
    });
    rows = rows.filter(function (lv) {
      if (statusFilter === 'Pending' && pendingSet.indexOf(lv.status) === -1) return false;
      if (statusFilter !== 'All' && statusFilter !== 'Pending' && lv.status !== statusFilter) return false;
      if (search && !U.matches([I.employeeName(lv.employeeId), lv.leaveType, lv.status, lv.payType, lv.remarks].join(' '), search)) return false;
      return true;
    });

    const body = !summary.total
      ? UI.empty({
          icon: 'userCheck', title: 'No leave applications yet',
          text: 'Record leave applications and AO Desk will count the days for you — working days for most leaves, calendar days for maternity and paternity.',
          action: '<button class="btn btn-primary" data-action="leave-new">' + AO.icon('plus', 16) + ' Record first leave</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No leave applications match these filters',
            text: 'Try a different status or search term.',
            action: '<button class="btn btn-outline btn-sm" data-action="leave-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Employee</th><th>Leave type</th><th>Period</th><th>Pay type</th><th>Status</th><th>Filed</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (lv) {
            const e = I.employee(lv.employeeId);
            const pending = pendingSet.indexOf(lv.status) !== -1;
            return '<tr' + (pending ? ' class="tr-attention"' : '') + '>' +
              '<td><div class="person-cell">' + UI.avatar(e ? e.name : '?', { small: true }) + '<div><button class="cell-link" data-action="leave-edit" data-id="' + esc(lv.id) + '">' + esc(e ? e.name : 'Unassigned') + '</button><div class="cell-sub">' + esc(e && e.position ? e.position : '') + '</div></div></div></td>' +
              '<td><strong>' + esc(lv.leaveType) + '</strong>' + (lv.remarks ? '<div class="cell-sub cell-sub--clamp">' + esc(U.truncate(lv.remarks, 40)) + '</div>' : '') + '</td>' +
              '<td>' + leavePeriod(lv) + '</td>' +
              '<td>' + esc(lv.payType || 'With Pay') + '</td>' +
              '<td>' + UI.status(lv.status) + '</td>' +
              '<td class="nowrap">' + (lv.filedDate ? esc(U.fmtDate(lv.filedDate)) : '—') + '</td>' +
              '<td><div class="row-actions">' +
                (pending ? '<button class="btn-icon btn-icon--green" data-action="leave-approve" data-id="' + esc(lv.id) + '" title="Approve leave" aria-label="Approve leave">' + AO.icon('check', 16) + '</button>' +
                  '<button class="btn-icon btn-icon--danger" data-action="leave-disapprove" data-id="' + esc(lv.id) + '" title="Disapprove leave" aria-label="Disapprove leave">' + AO.icon('x', 16) + '</button>' : '') +
                UI.rowBtn('leave-edit', lv.id, 'edit', 'Edit leave application') +
                UI.rowBtn('leave-delete', lv.id, 'trash', 'Delete leave application', 'btn-icon--danger') +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Personnel Administration', title: 'Leave Tracker',
        subtitle: 'Record leave applications with automatic day counts, act on pending requests, and keep a clean history.',
        actions: '<button class="btn btn-primary" data-action="leave-new">' + AO.icon('plus', 16) + ' Record leave</button>'
      }) +
      tabs('leave') +
      UI.summaryStrip([
        { label: 'Awaiting action', value: String(summary.pending.length), tone: summary.pending.length ? 'amber' : 'green', sub: 'Draft, Filed, or For Action' },
        { label: 'Approved applications', value: String(summary.approved.length), tone: 'green', sub: U.sum(summary.approved, function (l) { return U.num(l.days); }) + ' leave days in total' },
        { label: 'Disapproved', value: String(summary.disapproved.length), sub: 'For the record' },
        { label: 'All applications', value: String(summary.total), sub: 'Current workspace' }
      ]) +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('leave-search', 'leaveSearch', 'Search employee, leave type, or remarks…', search) +
          UI.filterSelect('leave-status', 'leaveStatus', LEAVE_FILTERS, statusFilter, 'Filter by leave status') +
          '<div class="toolbar-meta">' + (summary.total ? 'Showing ' + rows.length + ' of ' + summary.total + ' applications' : '') +
          ((search || statusFilter !== 'All') && summary.total ? '<button class="link-btn" data-action="leave-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + body +
      '</section>' +
      '<div class="tip-row">' +
        '<div class="tip">' + AO.icon('info', 16) + '<span><strong>Day counting:</strong> Vacation, Sick, Solo Parent, Special Privilege, Study, and other regular leaves count working days (Mon–Fri). Maternity and Paternity leaves count calendar days. You can always override the days field.</span></div>' +
      '</div>' +
    '</div>';
  }

  AO.actions['leave-clear'] = function () {
    AO.ui.filters.leaveSearch = '';
    AO.ui.filters.leaveStatus = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  /* =========================================================
     BENEFITS — planners + cases
     ========================================================= */

  function planners() {
    if (!AO.ui.planners) {
      const today = U.todayISO();
      AO.ui.planners = {
        maternity: { start: U.addMonths(today, 1), solo: false },
        step: { lastDate: U.addMonths(today, -20), interval: 3 },
        retirement: { dob: U.addYears(today, -57), appointment: U.addYears(today, -24), amc: 32000 }
      };
    }
    return AO.ui.planners;
  }

  function waitLabel(days) {
    if (days === null) return '';
    if (days <= 0) return 'Eligible now';
    if (days < 45) return 'In ' + days + ' ' + U.plural(days, 'day');
    const months = Math.round(days / 30.4375);
    const y = Math.floor(months / 12), m = months % 12;
    if (y && m) return 'In ' + y + ' ' + U.plural(y, 'year') + ' and ' + m + ' ' + U.plural(m, 'month');
    if (y) return 'In ' + y + ' ' + U.plural(y, 'year');
    return 'In ' + Math.max(1, months) + ' ' + U.plural(Math.max(1, months), 'month');
  }

  function longDate(iso) {
    return U.fmtDate(iso, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }

  function maternityResult(p) {
    const m = I.maternityPlanner(p.start, p.solo);
    if (!m) return '<div class="result-empty">' + AO.icon('calendar', 20) + '<span>Choose a leave start date to estimate the maternity leave period.</span></div>';
    return '<div class="result-card">' +
      '<div class="result-head">' +
        '<div><span class="result-kicker">Estimated leave period</span><strong class="result-big">' + m.days + ' days</strong></div>' +
        '<span class="badge badge--' + (m.solo ? 'violet' : 'blue') + '">' + (m.solo ? 'Solo parent · RA 11210' : 'RA 11210') + '</span>' +
      '</div>' +
      '<div class="result-dates result-dates--3">' +
        '<div class="result-date"><span>Leave starts</span><strong>' + esc(longDate(m.start)) + '</strong></div>' +
        '<div class="result-date"><span>Last day of leave</span><strong>' + esc(longDate(m.end)) + '</strong></div>' +
        '<div class="result-date result-date--accent"><span>Return to work</span><strong>' + esc(longDate(m.returnDate)) + '</strong></div>' +
      '</div>' +
      '<p class="result-note">Calendar days are counted, including weekends and holidays. Under RA 11210, maternity leave is 105 days, or 120 days for solo parents, with an optional additional 30 days without pay. Verify filing requirements with HRMO.</p>' +
    '</div>';
  }

  function stepResult(p) {
    const s = I.stepPlanner(p.lastDate, p.interval);
    if (!s) return '<div class="result-empty">' + AO.icon('trendingUp', 20) + '<span>Enter the date of the employee’s last step increment to project the next one.</span></div>';
    return '<div class="result-card">' +
      '<div class="result-head">' +
        '<div><span class="result-kicker">Projected next step eligibility</span><strong class="result-big result-big--date">' + esc(U.fmtDate(s.next)) + '</strong></div>' +
        '<span class="badge badge--' + (s.eligible ? 'green' : 'amber') + '">' + esc(waitLabel(s.days)) + '</span>' +
      '</div>' +
      '<div class="result-dates result-dates--2">' +
        '<div class="result-date"><span>Last step / increment date</span><strong>' + esc(U.fmtDate(s.lastDate)) + '</strong></div>' +
        '<div class="result-date"><span>Interval used</span><strong>' + esc(String(s.years)) + ' ' + U.plural(U.num(s.years), 'year') + '</strong></div>' +
      '</div>' +
      '<p class="result-note">Projection assumes a ' + esc(String(s.years)) + '-year interval from the date you entered. Confirm the latest DepEd/DBM step increment guidelines, performance requirements, and the employee’s actual last step date with HRMO before filing.</p>' +
    '</div>';
  }

  function retirementResult(p) {
    const r = I.retirementPlanner(p);
    if (!r) return '<div class="result-empty">' + AO.icon('landmark', 20) + '<span>Enter a valid date of birth, first appointment date, and average monthly compensation to estimate retirement benefits.</span></div>';
    const opt = r.optional, comp = r.compulsory;
    const optBadge = r.eligibleNow ? UI.badge('Eligible now', 'green') : '<span class="badge badge--amber">' + esc(waitLabel(U.daysFromToday(r.optionalDate))) + '</span>';
    const pensionStart = U.addYears(r.optionalDate, 5);
    return '<div class="result-card result-card--retirement">' +
      '<div class="result-head">' +
        '<div><span class="result-kicker">Estimated basic monthly pension (BMP) at optional retirement</span><strong class="result-big">' + U.peso(opt.bmp) + '</strong><span class="result-kicker">' + esc(opt.years.toFixed(1)) + ' years of service · revalued AMC ' + U.peso(r.revaluedAmc) + '</span></div>' +
        optBadge +
      '</div>' +
      '<div class="result-dates result-dates--2">' +
        '<div class="result-date"><span>Optional retirement · age 60 + 15 years</span><strong>' + esc(U.fmtDate(r.optionalDate)) + '</strong><small>' + (r.eligibleNow ? 'Eligibility met as of today' : 'Projected eligibility') + ' · BMP ' + U.peso(opt.bmp) + '</small></div>' +
        '<div class="result-date"><span>Compulsory retirement · age 65</span><strong>' + esc(U.fmtDate(r.compulsoryDate)) + '</strong><small>' + (r.compulsoryNote ? esc(r.compulsoryNote) : 'BMP at that date: ' + U.peso(comp.bmp)) + '</small></div>' +
      '</div>' +
      '<div class="ret-options">' +
        '<div class="ret-option"><span class="ret-tag">Option 1 · 60 × BMP + pension after 5 years</span><strong>' + U.peso(opt.lump) + '</strong><span class="ret-label">Lump sum at retirement, then monthly pension for life</span><p>Receive ' + U.peso(opt.lump) + ' lump sum at retirement. After the five-year guaranteed period (starting ' + esc(U.fmtDate(pensionStart)) + '), receive ' + U.peso(opt.bmp) + ' per month for life.</p></div>' +
        '<div class="ret-option ret-option--alt"><span class="ret-tag">Option 2 · 18 × BMP + immediate pension</span><strong>' + U.peso(opt.cash) + '</strong><span class="ret-label">Cash at retirement + monthly pension right away</span><p>Receive ' + U.peso(opt.cash) + ' cash at retirement plus ' + U.peso(opt.bmp) + ' per month for life immediately, with no five-year guarantee.</p></div>' +
      '</div>' +
      '<p class="result-note">Planning estimate only, based on RA 8291 Sections 9 and 13: BMP = 37.5% of revalued AMC plus 2.5% for each year of service over 15 (capped at 90% of AMC, with a statutory minimum). Actual benefits depend on your official GSIS service record, AMC, and applicable retirement rules — confirm with GSIS before committing.</p>' +
    '</div>';
  }

  function planFields(p) {
    return '<div class="form-grid form-grid--three">' +
      '<label class="field" for="ret-dob"><span class="field-label">Date of birth</span><input class="input" id="ret-dob" type="date" data-plan-field="retirement" data-pkey="dob" value="' + esc(p.dob) + '"></label>' +
      '<label class="field" for="ret-appointment"><span class="field-label">First appointment date</span><input class="input" id="ret-appointment" type="date" data-plan-field="retirement" data-pkey="appointment" value="' + esc(p.appointment) + '"></label>' +
      '<label class="field" for="ret-amc"><span class="field-label">Average monthly compensation (₱)</span><input class="input" id="ret-amc" type="number" min="0" step="0.01" inputmode="decimal" data-plan-field="retirement" data-pkey="amc" value="' + esc(p.amc) + '"></label>' +
    '</div>';
  }

  function plannerCard(kind, body) {
    return body;
  }

  function renderPlanners() {
    const p = planners();
    const matInputs = '<div class="form-grid form-grid--two">' +
      '<label class="field" for="mat-start"><span class="field-label">Leave start date</span><input class="input" id="mat-start" type="date" data-plan-field="maternity" data-pkey="start" value="' + esc(p.maternity.start) + '"></label>' +
      '<label class="check-field" for="mat-solo"><input type="checkbox" id="mat-solo" data-plan-field="maternity" data-pkey="solo"' + (p.maternity.solo ? ' checked' : '') + '><span class="check-ui">' + AO.icon('check', 14) + '</span><span class="check-text"><strong>Solo parent</strong><small>Adds 15 days under RA 11210 (120 days total).</small></span></label>' +
    '</div>';
    const stepInputs = '<div class="form-grid form-grid--two">' +
      '<label class="field" for="step-last"><span class="field-label">Date of last step / increment</span><input class="input" id="step-last" type="date" data-plan-field="step" data-pkey="lastDate" value="' + esc(p.step.lastDate) + '"></label>' +
      '<label class="field" for="step-interval"><span class="field-label">Interval (years)</span><input class="input" id="step-interval" type="number" min="0.5" max="10" step="0.5" data-plan-field="step" data-pkey="interval" value="' + esc(p.step.interval) + '"><span class="hint">Usually every 3 years, subject to guidelines.</span></label>' +
    '</div>';
    const retInputs = planFields(p.retirement);

    return '<div class="planner-grid">' +
      '<section class="card planner-card">' +
        '<div class="planner-head"><span class="planner-icon planner-icon--blue">' + AO.icon('heart', 20) + '</span><div><h2>Maternity leave planner</h2><p>Work out the leave period and return-to-work date under RA 11210.</p></div></div>' +
        matInputs +
        '<div id="maternity-result" class="planner-result">' + maternityResult(p.maternity) + '</div>' +
        '<div class="planner-foot"><button class="btn btn-soft btn-sm" data-action="planner-to-case" data-plan="maternity">' + AO.icon('plus', 15) + ' Create benefit case from this plan</button><span class="muted">105 days · 120 for solo parents</span></div>' +
      '</section>' +
      '<section class="card planner-card">' +
        '<div class="planner-head"><span class="planner-icon planner-icon--gold">' + AO.icon('trendingUp', 20) + '</span><div><h2>Step increment planner</h2><p>Project the next step eligibility date from the last step and interval.</p></div></div>' +
        stepInputs +
        '<div id="step-result" class="planner-result">' + stepResult(p.step) + '</div>' +
        '<div class="planner-foot"><button class="btn btn-soft btn-sm" data-action="planner-to-case" data-plan="step">' + AO.icon('plus', 15) + ' Create benefit case from this plan</button><span class="muted">Verify with HRMO</span></div>' +
      '</section>' +
      '<section class="card planner-card planner-card--wide">' +
        '<div class="planner-head"><span class="planner-icon planner-icon--green">' + AO.icon('landmark', 20) + '</span><div><h2>GSIS retirement planner <span class="head-tag">RA 8291</span></h2><p>Estimate optional and compulsory retirement dates, the basic monthly pension, and the two retirement benefit options.</p></div></div>' +
        retInputs +
        '<div id="retirement-result" class="planner-result">' + retirementResult(p.retirement) + '</div>' +
        '<div class="planner-foot"><button class="btn btn-soft btn-sm" data-action="planner-to-case" data-plan="retirement">' + AO.icon('plus', 15) + ' Create benefit case from this plan</button><span class="muted">For planning estimates only — confirm with GSIS.</span></div>' +
      '</section>' +
    '</div>';
  }

  function mountBenefits(root) {
    if (!root) return;
    const inputs = root.querySelectorAll('[data-plan-field]');
    if (!inputs.length) return;
    function handler(e) {
      const el = e.currentTarget;
      const group = el.dataset.planField, key = el.dataset.pkey;
      const pl = planners()[group];
      if (!pl) return;
      pl[key] = el.type === 'checkbox' ? el.checked : el.value;
      const ids = { maternity: '#maternity-result', step: '#step-result', retirement: '#retirement-result' };
      const box = root.querySelector(ids[group]);
      if (!box) return;
      const p = planners();
      if (group === 'maternity') box.innerHTML = maternityResult(p.maternity);
      else if (group === 'step') box.innerHTML = stepResult(p.step);
      else box.innerHTML = retirementResult(p.retirement);
    }
    inputs.forEach(function (el) {
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });
  }

  AO.actions['benefit-tab'] = function (el) {
    AO.ui.benefitTab = el.dataset.tab === 'cases' ? 'cases' : 'planners';
    AO.app.refresh({ preserveFocus: false });
  };

  AO.actions['planner-to-case'] = function (el) {
    const which = el.dataset.plan;
    const p = planners();
    if (which === 'maternity') {
      const m = I.maternityPlanner(p.maternity.start, p.maternity.solo);
      if (!m) return AO.app.toast('Choose a valid leave start date first.', 'error');
      AO.ui.benefitTab = 'cases';
      AO.Editors.openBenefit(null, {
        type: 'Maternity',
        summary: 'Maternity leave — ' + m.days + ' days (return-to-work ' + U.fmtDate(m.returnDate) + ')',
        targetDate: U.addDays(m.start, -14),
        status: 'For Filing', agency: 'HRMO / Division',
        notes: 'Leave period: ' + U.fmtDate(m.start) + ' to ' + U.fmtDate(m.end) + '. Return to work: ' + U.fmtDate(m.returnDate) + '. ' + (m.solo ? 'Solo parent — 120 days under RA 11210.' : '105 days under RA 11210.') + ' Verify requirements with HRMO.'
      });
    } else if (which === 'step') {
      const s = I.stepPlanner(p.step.lastDate, p.step.interval);
      if (!s) return AO.app.toast('Enter the last step date first.', 'error');
      AO.ui.benefitTab = 'cases';
      AO.Editors.openBenefit(null, {
        type: 'Step Increment',
        summary: 'Step increment eligibility — next step projected ' + U.fmtDate(s.next),
        targetDate: U.addDays(s.next, -30),
        status: 'For Computation', agency: 'HRMO / Division',
        notes: 'Last step date: ' + U.fmtDate(s.lastDate) + '. Interval used: ' + s.years + ' years. Projected eligibility: ' + U.fmtDate(s.next) + '. Verify guidelines, performance ratings, and service record with HRMO.'
      });
    } else {
      const r = I.retirementPlanner(p.retirement);
      if (!r) return AO.app.toast('Complete the retirement planner inputs first.', 'error');
      AO.ui.benefitTab = 'cases';
      AO.Editors.openBenefit(null, {
        type: 'Retirement',
        summary: 'Optional retirement (RA 8291) — target ' + U.fmtDate(r.optionalDate),
        targetDate: U.addDays(r.optionalDate, -60),
        status: 'For Computation', agency: 'GSIS',
        notes: 'Planning estimate: optional retirement ' + U.fmtDate(r.optionalDate) + '; compulsory ' + U.fmtDate(r.compulsoryDate) + '; estimated BMP ' + U.peso(r.optional.bmp) + '; Option 1 lump sum ' + U.peso(r.optional.lump) + '; Option 2 cash ' + U.peso(r.optional.cash) + '. Confirm with GSIS and prepare service record and requirements.'
      });
    }
  };

  function renderCases() {
    const cases = (S().benefitCases || []).slice().sort(function (a, b) {
      const ac = a.status === 'Completed' ? 1 : 0, bc = b.status === 'Completed' ? 1 : 0;
      if (ac !== bc) return ac - bc;
      return (a.targetDate || '9999-12-31') < (b.targetDate || '9999-12-31') ? -1 : 1;
    });
    if (!cases.length) {
      return '<section class="card">' + UI.empty({
        icon: 'heart', title: 'No benefit cases yet',
        text: 'Create a case for maternity, step increment, or retirement so requirements and follow-ups stay visible.',
        action: '<button class="btn btn-primary" data-action="benefit-new">' + AO.icon('plus', 16) + ' Add first benefit case</button>'
      }) + '</section>';
    }
    return '<section class="card"><div class="table-wrap"><table class="table">' +
      '<thead><tr><th>Employee</th><th>Benefit</th><th>Summary</th><th>Target date</th><th>Coordinating office</th><th>Status</th><th class="th-actions">Actions</th></tr></thead>' +
      '<tbody>' + cases.map(function (b) {
        const e = I.employee(b.employeeId);
        const typeTone = b.type === 'Retirement' ? 'green' : b.type === 'Maternity' ? 'blue' : 'gold';
        return '<tr>' +
          '<td><div class="person-cell">' + UI.avatar(e ? e.name : '?', { small: true }) + '<div><button class="cell-link" data-action="benefit-edit" data-id="' + esc(b.id) + '">' + esc(e ? e.name : 'Unassigned') + '</button><div class="cell-sub">' + esc(e && e.position ? e.position : '') + '</div></div></div></td>' +
          '<td>' + UI.badge(b.type || '—', typeTone) + '</td>' +
          '<td><strong>' + esc(U.truncate(b.summary, 64)) + '</strong>' + (b.notes ? '<div class="cell-sub cell-sub--clamp">' + esc(U.truncate(b.notes, 78)) + '</div>' : '') + '</td>' +
          '<td>' + (b.status === 'Completed' ? '<span class="muted">' + esc(b.targetDate ? U.fmtDate(b.targetDate) : '—') + '</span>' : UI.dueLabel(b.targetDate)) + '</td>' +
          '<td>' + esc(b.agency || '—') + '</td>' +
          '<td>' + UI.status(b.status) + '</td>' +
          '<td><div class="row-actions">' + UI.rowBtn('benefit-edit', b.id, 'edit', 'Edit benefit case') + UI.rowBtn('benefit-delete', b.id, 'trash', 'Delete benefit case', 'btn-icon--danger') + '</div></td>' +
        '</tr>';
      }).join('') + '</tbody></table></div></section>';
  }

  function renderBenefits() {
    const cases = S().benefitCases || [];
    const open = cases.filter(function (b) { return b.status !== 'Completed'; });
    const tab = AO.ui.benefitTab === 'cases' ? 'cases' : 'planners';
    const count = function (type) { return cases.filter(function (b) { return b.type === type && b.status !== 'Completed'; }).length; };
    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Personnel Administration', title: 'Benefits & Retirements',
        subtitle: 'Plan maternity leave, step increments, and GSIS retirement — then track each case through filing and completion.',
        actions: '<button class="btn btn-primary" data-action="benefit-new">' + AO.icon('plus', 16) + ' Add benefit case</button>'
      }) +
      tabs('benefits') +
      UI.summaryStrip([
        { label: 'Open benefit cases', value: String(open.length), tone: open.length ? 'amber' : 'green', sub: U.plural(open.length, 'case') + ' not yet completed' },
        { label: 'Maternity', value: String(count('Maternity')), sub: 'open cases', tone: 'blue' },
        { label: 'Step increment', value: String(count('Step Increment')), sub: 'open cases', tone: 'amber' },
        { label: 'Retirement', value: String(count('Retirement')), sub: 'open cases', tone: 'green' }
      ]) +
      '<div class="subtabs" role="tablist" aria-label="Benefits sections">' +
        '<button class="subtab' + (tab === 'planners' ? ' is-active' : '') + '" data-action="benefit-tab" data-tab="planners" role="tab" aria-selected="' + (tab === 'planners') + '">' + AO.icon('sparkles', 16) + ' Planners & calculators</button>' +
        '<button class="subtab' + (tab === 'cases' ? ' is-active' : '') + '" data-action="benefit-tab" data-tab="cases" role="tab" aria-selected="' + (tab === 'cases') + '">' + AO.icon('clipboard', 16) + ' Benefit cases <span class="tab-count">' + cases.length + '</span></button>' +
      '</div>' +
      (tab === 'planners' ? renderPlanners() : renderCases()) +
    '</div>';
  }

  /* =========================================================
     AGENCY LIAISON
     ========================================================= */

  function agencyPill(agency) {
    const cls = agency === 'GSIS' ? 'gsis' : agency === 'PhilHealth' ? 'philhealth' : agency === 'Pag-IBIG' ? 'pagibig' : 'other';
    return '<span class="agency-pill agency-pill--' + cls + '">' + esc(agency || 'Other') + '</span>';
  }

  AO.actions['agency-complete'] = function (el) {
    const a = I.find(S().agencyRequests, el.dataset.id);
    if (!a) return;
    if (a.status === 'Completed') {
      a.status = 'Pending';
      AO.app.commit(a.agency + ' request reopened.', 'info');
    } else {
      a.status = 'Completed';
      AO.app.commit(a.agency + ' request marked as completed.', 'success');
    }
  };

  function renderAgencies() {
    const f = filters();
    const summary = I.agencySummary();
    const search = f.agencySearch || '';
    const agencyFilter = f.agencyFilter || 'All';
    const statusFilter = f.agencyStatus || 'All';
    let rows = (S().agencyRequests || []).slice().sort(function (a, b) {
      const ac = a.status === 'Completed' ? 1 : 0, bc = b.status === 'Completed' ? 1 : 0;
      if (ac !== bc) return ac - bc;
      const ad = a.dueDate || '9999-12-31', bd = b.dueDate || '9999-12-31';
      if (ad !== bd) return ad < bd ? -1 : 1;
      return U.byName(a.agency, b.agency);
    });
    rows = rows.filter(function (a) {
      if (agencyFilter !== 'All' && a.agency !== agencyFilter) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (search && !U.matches([a.subject, a.agency, a.referenceNo, a.remarks, I.employeeName(a.employeeId)].join(' '), search)) return false;
      return true;
    });
    const active = Boolean(search || agencyFilter !== 'All' || statusFilter !== 'All');
    const total = (S().agencyRequests || []).length;

    const body = !total
      ? UI.empty({
          icon: 'building', title: 'No agency requests logged',
          text: 'Keep GSIS, PhilHealth, and Pag-IBIG follow-ups in one place with reference numbers and due dates.',
          action: '<button class="btn btn-primary" data-action="agency-new">' + AO.icon('plus', 16) + ' Log first request</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No agency requests match these filters',
            text: 'Try a different agency or status.',
            action: '<button class="btn btn-outline btn-sm" data-action="agency-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Agency</th><th>Request</th><th>Reference no.</th><th>Follow-up date</th><th>Status</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (a) {
            const e = a.employeeId ? I.employee(a.employeeId) : null;
            const done = a.status === 'Completed';
            return '<tr>' +
              '<td>' + agencyPill(a.agency) + '</td>' +
              '<td><strong>' + esc(a.subject) + '</strong><div class="cell-sub">' + (e ? esc(e.name) : 'Not linked to an employee') + (a.remarks ? ' · ' + esc(U.truncate(a.remarks, 46)) : '') + '</div></td>' +
              '<td class="nowrap">' + (a.referenceNo ? '<span class="mono">' + esc(a.referenceNo) + '</span>' : '<span class="muted">—</span>') + '</td>' +
              '<td>' + (done ? '<span class="muted">' + esc(a.dueDate ? U.fmtDate(a.dueDate) : '—') + '</span>' : UI.dueLabel(a.dueDate)) + '</td>' +
              '<td>' + UI.status(a.status) + '</td>' +
              '<td><div class="row-actions">' +
                '<button class="btn-icon ' + (done ? '' : 'btn-icon--green') + '" data-action="agency-complete" data-id="' + esc(a.id) + '" title="' + (done ? 'Reopen request' : 'Mark completed') + '" aria-label="' + (done ? 'Reopen request' : 'Mark completed') + '">' + AO.icon(done ? 'refresh' : 'checkCircle', 16) + '</button>' +
                UI.rowBtn('agency-edit', a.id, 'edit', 'Edit agency request') +
                UI.rowBtn('agency-delete', a.id, 'trash', 'Delete agency request', 'btn-icon--danger') +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Personnel Administration', title: 'Agency Liaison',
        subtitle: 'Coordinate with GSIS, PhilHealth, and Pag-IBIG from one follow-up log — never lose a reference number again.',
        actions: '<button class="btn btn-primary" data-action="agency-new">' + AO.icon('plus', 16) + ' Log agency request</button>'
      }) +
      tabs('agencies') +
      UI.summaryStrip([
        { label: 'Open requests', value: String(summary.open), tone: summary.open ? 'blue' : 'green', sub: 'Not yet completed' },
        { label: 'GSIS', value: String(summary.gsis), sub: 'open' },
        { label: 'PhilHealth', value: String(summary.philhealth), sub: 'open' },
        { label: 'Pag-IBIG', value: String(summary.pagibig), sub: 'open' },
        { label: 'Overdue follow-ups', value: String(summary.overdue), tone: summary.overdue ? 'red' : 'green', sub: summary.dueSoon ? summary.dueSoon + ' due within 7 days' : 'None due soon' }
      ]) +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('agency-search', 'agencySearch', 'Search subject, reference number, employee, or remarks…', search) +
          UI.filterSelect('agency-filter', 'agencyFilter', ['All'].concat(C.AGENCIES).map(function (v) { return { value: v, label: v === 'All' ? 'All agencies' : v }; }), agencyFilter, 'Filter by agency') +
          UI.filterSelect('agency-status', 'agencyStatus', ['All'].concat(C.AGENCY_STATUSES).map(function (v) { return { value: v, label: v === 'All' ? 'All statuses' : v }; }), statusFilter, 'Filter by request status') +
          '<div class="toolbar-meta">' + (total ? 'Showing ' + rows.length + ' of ' + total + ' requests' : '') +
          (active && total ? '<button class="link-btn" data-action="agency-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + body +
      '</section>' +
    '</div>';
  }

  AO.actions['agency-clear'] = function () {
    AO.ui.filters.agencySearch = '';
    AO.ui.filters.agencyFilter = 'All';
    AO.ui.filters.agencyStatus = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  /* =========================================================
     Register views & overrides
     ========================================================= */

  AO.actions['benefit-new'] = function () {
    AO.ui.benefitTab = 'cases';
    AO.Editors.openBenefit(null);
  };

  AO.views = AO.views || {};
  AO.views.personnelFiles = { render: renderFiles };
  AO.views.personnelDtr = { render: renderDtr };
  AO.views.personnelLeave = { render: renderLeave };
  AO.views.personnelBenefits = { render: renderBenefits, mount: mountBenefits };
  AO.views.personnelAgencies = { render: renderAgencies };
})();
