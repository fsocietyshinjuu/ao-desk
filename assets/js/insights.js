/* AO Desk — derived insights and calculations */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const C = AO.Constants;
  const I = {};

  function st() { return AO.Store.state; }
  function list(name) { return (st() && st()[name]) || []; }
  function byId(items, id) {
    for (let i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }

  I.find = byId;
  I.employee = function (id) { return byId(list('employees'), id); };
  I.employeeName = function (id) {
    const e = I.employee(id);
    return e ? e.name : 'Unassigned';
  };
  I.item = function (id) { return byId(list('inventory'), id); };

  I.activeEmployees = function () {
    return list('employees').filter(function (e) { return e.employmentStatus !== 'Separated'; });
  };

  /* ----- 201 files ----- */
  I.fileStats = function (emp) {
    const docs = (emp && emp.docs) || {};
    let required = 0, done = 0;
    const missing = [];
    C.DOCS.forEach(function (d) {
      const v = docs[d.key];
      if (v === 'na') return;
      required++;
      if (v === true) done++;
      else missing.push(d.label);
    });
    const pct = required ? Math.round((done / required) * 100) : 100;
    return { required: required, done: done, na: C.DOCS.length - required, missing: missing, pct: pct, complete: missing.length === 0 };
  };

  I.filesSummary = function () {
    const emps = I.activeEmployees();
    const rows = emps.map(function (e) { return { employee: e, stats: I.fileStats(e) }; });
    const complete = rows.filter(function (r) { return r.stats.complete; }).length;
    const missingTotal = U.sum(rows, function (r) { return r.stats.missing.length; });
    return {
      total: emps.length,
      complete: complete,
      incomplete: emps.length - complete,
      completePct: U.pct(complete, emps.length),
      openRequirements: missingTotal,
      rows: rows
    };
  };

  I.employeeDependencies = function (id) {
    const deps = [];
    [['dtr', 'DTR record'], ['leaves', 'leave application'], ['benefitCases', 'benefit case'], ['agencyRequests', 'agency request']].forEach(function (pair) {
      const n = list(pair[0]).filter(function (x) { return x.employeeId === id; }).length;
      if (n) deps.push(n + ' ' + U.plural(n, pair[1]));
    });
    return deps;
  };

  /* ----- Leave ----- */
  I.leaveType = function (type) {
    return C.LEAVE_TYPES.filter(function (t) { return t.value === type; })[0] || { value: type || 'Other', mode: 'working' };
  };

  I.leaveDaysAuto = function (type, start, end) {
    const n = U.diffDays(start, end);
    if (n === null || n < 0) return 0;
    const mode = I.leaveType(type).mode;
    return mode === 'calendar' ? n + 1 : U.workingDays(start, end);
  };

  I.leaveModeHint = function (type) {
    const mode = I.leaveType(type).mode;
    if (mode === 'calendar') {
      return 'Calendar days are counted for this leave type (including weekends). For maternity, RA 11210 provides 105 days, or 120 days for solo parents — verify with HRMO.';
    }
    return 'Working days (Monday–Friday) are counted. You can adjust the days field for holidays or agency rules.';
  };

  I.pendingLeaves = function () {
    return list('leaves').filter(function (l) { return C.LEAVE_PENDING.indexOf(l.status) !== -1; });
  };

  I.leaveSummary = function () {
    const leaves = list('leaves');
    const pending = leaves.filter(function (l) { return C.LEAVE_PENDING.indexOf(l.status) !== -1; });
    const approved = leaves.filter(function (l) { return l.status === 'Approved'; });
    const disapproved = leaves.filter(function (l) { return l.status === 'Disapproved'; });
    return {
      total: leaves.length,
      pending: pending,
      approved: approved,
      disapproved: disapproved,
      approvedDays: U.sum(approved, function (l) { return U.num(l.days); })
    };
  };

  /* ----- DTR ----- */
  I.dtrSummary = function () {
    const emps = I.activeEmployees();
    const month = U.currentMonth();
    const records = list('dtr');
    const current = records.filter(function (r) { return r.month === month; });
    const submittedThisMonth = emps.filter(function (e) {
      return records.some(function (r) { return r.employeeId === e.id && r.month === month && r.status === 'Submitted'; });
    }).length;
    return {
      month: month,
      records: records,
      current: current,
      active: emps.length,
      submittedThisMonth: submittedThisMonth,
      noEntryThisMonth: Math.max(0, emps.length - emps.filter(function (e) {
        return records.some(function (r) { return r.employeeId === e.id && r.month === month; });
      }).length),
      forSignature: records.filter(function (r) { return r.status === 'For Signature'; }).length,
      forConsolidation: records.filter(function (r) { return r.status === 'For Consolidation'; }).length
    };
  };

  /* ----- Procurement ----- */
  I.procurementNext = function (stage) {
    const i = C.PROC_STAGES.indexOf(stage);
    return (i >= 0 && i < C.PROC_STAGES.length - 1) ? C.PROC_STAGES[i + 1] : null;
  };

  I.procurementSummary = function () {
    const items = list('procurements');
    const active = items.filter(function (p) { return p.stage !== 'Completed'; });
    const pipeline = {};
    C.PROC_STAGES.forEach(function (s) { pipeline[s] = 0; });
    items.forEach(function (p) { if (pipeline[p.stage] === undefined) pipeline[p.stage] = 0; pipeline[p.stage]++; });
    return {
      total: items.length,
      active: active.length,
      activeValue: U.sum(active, function (p) { return U.num(p.amount); }),
      delivered: items.filter(function (p) { return p.stage === 'Delivered'; }).length,
      completed: items.filter(function (p) { return p.stage === 'Completed'; }).length,
      pipeline: pipeline
    };
  };

  /* ----- Inventory ----- */
  I.stockStatus = function (item) {
    const onHand = U.num(item.onHand);
    if (onHand <= 0) return { key: 'out', label: 'Out of stock', tone: 'red' };
    if (onHand <= U.num(item.reorderPoint)) return { key: 'low', label: 'Low stock', tone: 'amber' };
    return { key: 'in', label: 'In stock', tone: 'green' };
  };

  I.inventorySummary = function () {
    const items = list('inventory');
    const low = items.filter(function (i) { return U.num(i.onHand) <= U.num(i.reorderPoint); });
    const out = items.filter(function (i) { return U.num(i.onHand) <= 0; });
    return {
      total: items.length,
      stockValue: U.sum(items, function (i) { return U.num(i.onHand) * U.num(i.unitCost); }),
      low: low,
      lowCount: low.length,
      outCount: out.length,
      aboveCount: items.length - low.length,
      equipment: items.filter(function (i) { return i.kind === 'Equipment'; }).length,
      consumables: items.filter(function (i) { return i.kind !== 'Equipment'; }).length
    };
  };

  I.issuanceSummary = function () {
    const rows = list('issuances');
    const month = U.currentMonth();
    const monthRows = rows.filter(function (r) { return String(r.date || '').slice(0, 7) === month; });
    const recipients = {};
    rows.forEach(function (r) { if (r.issuedTo) recipients[r.issuedTo.trim().toLowerCase()] = true; });
    return {
      total: rows.length,
      quantity: U.sum(rows, function (r) { return U.num(r.quantity); }),
      thisMonth: monthRows.length,
      recipients: Object.keys(recipients).length,
      par: rows.filter(function (r) { return r.docType === 'PAR'; }).length,
      ics: rows.filter(function (r) { return r.docType === 'ICS'; }).length
    };
  };

  /* ----- Finance ----- */
  I.financeYear = function () {
    const f = AO.ui && AO.ui.filters && AO.ui.filters.financeYear;
    const n = parseInt(f, 10);
    return Number.isFinite(n) ? n : U.currentYear();
  };

  I.disbursementYear = function (d) {
    const raw = d.date || d.disbursedDate || '';
    return String(raw).slice(0, 4);
  };

  I.financeSummary = function (year) {
    const yr = parseInt(year, 10) || U.currentYear();
    const budgets = list('budgets').filter(function (b) { return Number(b.year) === yr; });
    const disbAll = list('disbursements').filter(function (d) { return I.disbursementYear(d) === String(yr); });
    const disbActive = disbAll.filter(function (d) { return d.stage !== 'Cancelled'; });

    const allot = {}, used = {}, counts = {};
    budgets.forEach(function (b) {
      allot[b.category] = (allot[b.category] || 0) + U.num(b.allotment);
    });
    disbActive.forEach(function (d) {
      used[d.category] = (used[d.category] || 0) + U.num(d.amount);
      counts[d.category] = (counts[d.category] || 0) + 1;
    });

    const seen = {};
    const cats = [];
    C.MOOE_CATEGORIES.forEach(function (c) {
      if ((allot[c] || 0) > 0 || (used[c] || 0) > 0) { cats.push(c); seen[c] = true; }
    });
    Object.keys(allot).concat(Object.keys(used)).forEach(function (c) {
      if (!seen[c]) { cats.push(c); seen[c] = true; }
    });

    const rows = cats.map(function (c) {
      const a = allot[c] || 0, u = used[c] || 0;
      return { category: c, allotment: a, utilized: u, available: a - u, pct: U.pct(u, a), over: a > 0 && u > a, noBudget: a === 0 && u > 0, count: counts[c] || 0 };
    });

    const totalBudget = U.sum(budgets, function (b) { return U.num(b.allotment); });
    const totalUtilized = U.sum(disbActive, function (d) { return U.num(d.amount); });
    const stageTotals = {};
    C.DISB_STAGES.forEach(function (s) { stageTotals[s] = { count: 0, amount: 0 }; });
    disbAll.forEach(function (d) {
      if (!stageTotals[d.stage]) stageTotals[d.stage] = { count: 0, amount: 0 };
      stageTotals[d.stage].count++;
      stageTotals[d.stage].amount += U.num(d.amount);
    });

    const unliquidated = disbActive.filter(function (d) { return d.stage === 'Disbursed'; });
    const today = U.todayISO();
    const overdue = unliquidated.filter(function (d) { return d.liquidationDue && d.liquidationDue < today; });
    const dueSoon = unliquidated.filter(function (d) { return d.liquidationDue && d.liquidationDue >= today && d.liquidationDue <= U.addDays(today, 7); });

    return {
      year: yr,
      budgets: budgets,
      rows: rows,
      totalBudget: totalBudget,
      totalUtilized: totalUtilized,
      totalAvailable: totalBudget - totalUtilized,
      utilPct: U.pct(totalUtilized, totalBudget),
      availablePct: totalBudget ? Math.round(((totalBudget - totalUtilized) / totalBudget) * 100) : 0,
      stageTotals: stageTotals,
      disbActive: disbActive,
      disbAll: U.sortBy(disbAll, function (d) { return d.date || ''; }, 'desc'),
      unliquidated: unliquidated,
      unliquidatedAmount: U.sum(unliquidated, function (d) { return U.num(d.amount); }),
      overdueCount: overdue.length,
      dueSoonCount: dueSoon.length
    };
  };

  I.liquidationQueue = function () {
    const today = U.todayISO();
    const soon = U.addDays(today, 7);
    return list('disbursements')
      .filter(function (d) { return d.stage === 'Disbursed'; })
      .map(function (d) {
        const overdue = !!(d.liquidationDue && d.liquidationDue < today);
        const dueSoon = !!(d.liquidationDue && d.liquidationDue >= today && d.liquidationDue <= soon);
        return Object.assign({}, d, { overdue: overdue, dueSoon: dueSoon, days: d.liquidationDue ? U.daysFromToday(d.liquidationDue) : null });
      })
      .sort(function (a, b) {
        const ad = a.liquidationDue || '9999-12-31';
        const bd = b.liquidationDue || '9999-12-31';
        return ad < bd ? -1 : ad > bd ? 1 : 0;
      });
  };

  /* ----- SDO submissions ----- */
  I.submissionState = function (sub) {
    if (sub.submittedDate) return { key: 'Submitted', label: 'Submitted', tone: 'green' };
    if (!sub.dueDate) return { key: 'Upcoming', label: 'No due date', tone: 'gray' };
    const days = U.daysFromToday(sub.dueDate);
    if (days < 0) return { key: 'Overdue', label: 'Overdue', tone: 'red', days: days };
    if (days <= 7) return { key: 'Due soon', label: 'Due soon', tone: 'amber', days: days };
    return { key: 'Upcoming', label: 'Upcoming', tone: 'gray', days: days };
  };

  I.submissionSummary = function () {
    const items = list('submissions').map(function (s) { return { sub: s, state: I.submissionState(s) }; });
    return {
      total: items.length,
      rows: items,
      submitted: items.filter(function (x) { return x.state.key === 'Submitted'; }).length,
      overdue: items.filter(function (x) { return x.state.key === 'Overdue'; }).length,
      dueSoon: items.filter(function (x) { return x.state.key === 'Due soon'; }).length,
      upcoming: items.filter(function (x) { return x.state.key === 'Upcoming'; }).length
    };
  };

  /* ----- Tasks ----- */
  I.taskSummary = function () {
    const tasks = list('tasks');
    const today = U.todayISO(), soon = U.addDays(today, 7);
    const open = tasks.filter(function (t) { return t.status === 'Open'; });
    return {
      total: tasks.length,
      open: open.length,
      done: tasks.filter(function (t) { return t.status === 'Done'; }).length,
      overdue: open.filter(function (t) { return t.dueDate && t.dueDate < today; }).length,
      dueSoon: open.filter(function (t) { return t.dueDate && t.dueDate >= today && t.dueDate <= soon; }).length,
      openTasks: open,
      doneTasks: tasks.filter(function (t) { return t.status === 'Done'; })
    };
  };

  I.tasksThisWeek = function () {
    const today = U.todayISO(), soon = U.addDays(today, 7);
    return U.sortBy(list('tasks').filter(function (t) {
      return t.status === 'Open' && t.dueDate && t.dueDate <= soon;
    }), function (t) { return t.dueDate; });
  };

  I.nextDeadline = function () {
    const today = U.todayISO();
    const upcoming = U.sortBy(list('tasks').filter(function (t) {
      return t.status === 'Open' && t.dueDate && t.dueDate >= today;
    }), function (t) { return t.dueDate; });
    return upcoming[0] || null;
  };

  /* ----- Agency liaison ----- */
  I.agencySummary = function () {
    const rows = list('agencyRequests');
    const open = rows.filter(function (r) { return r.status !== 'Completed'; });
    const today = U.todayISO(), soon = U.addDays(today, 7);
    return {
      total: rows.length,
      open: open.length,
      gsis: open.filter(function (r) { return r.agency === 'GSIS'; }).length,
      philhealth: open.filter(function (r) { return r.agency === 'PhilHealth'; }).length,
      pagibig: open.filter(function (r) { return r.agency === 'Pag-IBIG'; }).length,
      other: open.filter(function (r) { return ['GSIS', 'PhilHealth', 'Pag-IBIG'].indexOf(r.agency) === -1; }).length,
      overdue: open.filter(function (r) { return r.dueDate && r.dueDate < today; }).length,
      dueSoon: open.filter(function (r) { return r.dueDate && r.dueDate >= today && r.dueDate <= soon; }).length
    };
  };

  /* ----- Dashboard ----- */
  I.hasData = function () {
    const state = st();
    return !!state && AO.Store.collections.some(function (name) { return (state[name] || []).length > 0; });
  };

  I.dataCounts = function () {
    const state = st();
    return {
      employees: list('employees').length,
      dtr: list('dtr').length,
      leaves: list('leaves').length,
      benefitCases: list('benefitCases').length,
      agencyRequests: list('agencyRequests').length,
      procurements: list('procurements').length,
      inventory: list('inventory').length,
      issuances: list('issuances').length,
      budgets: list('budgets').length,
      disbursements: list('disbursements').length,
      submissions: list('submissions').length,
      tasks: list('tasks').length
    };
  };

  I.buildAttention = function () {
    const state = st();
    const today = U.todayISO();
    const soon = U.addDays(today, 7);
    const items = [];

    /* Overdue tasks */
    const overdueTasks = U.sortBy(list('tasks').filter(function (t) { return t.status === 'Open' && t.dueDate && t.dueDate < today; }), function (t) { return t.dueDate; });
    if (overdueTasks.length) {
      items.push({
        key: 'tasks-overdue', tone: 'danger', icon: 'checklist', count: overdueTasks.length, sort: 1,
        title: overdueTasks.length + ' overdue ' + U.plural(overdueTasks.length, 'task'),
        meta: overdueTasks[0].title + (overdueTasks.length > 1 ? ' (+' + (overdueTasks.length - 1) + ' more)' : ''),
        cta: 'Review tasks', route: '#/tasks'
      });
    }

    /* Liquidations */
    const queue = I.liquidationQueue();
    const overLiq = queue.filter(function (d) { return d.overdue; });
    if (overLiq.length) {
      items.push({
        key: 'liq-overdue', tone: 'danger', icon: 'receipt', count: overLiq.length, sort: 2,
        title: overLiq.length + ' ' + U.plural(overLiq.length, 'liquidation') + ' overdue',
        meta: U.peso(U.sum(overLiq, function (d) { return d.amount; })) + ' unliquidated — ' + overLiq[0].payee + (overLiq.length > 1 ? ' (+' + (overLiq.length - 1) + ' more)' : ''),
        cta: 'Open queue', route: '#/finance/liquidation'
      });
    }
    const soonLiq = queue.filter(function (d) { return !d.overdue && d.dueDate && d.dueDate >= today && d.dueDate <= soon; });
    if (soonLiq.length) {
      items.push({
        key: 'liq-soon', tone: 'warn', icon: 'clock', count: soonLiq.length, sort: 5,
        title: soonLiq.length + ' ' + U.plural(soonLiq.length, 'liquidation') + ' due within 7 days',
        meta: U.peso(U.sum(soonLiq, function (d) { return d.amount; })) + ' — next: ' + soonLiq[0].payee + ' (' + U.relativeDay(soonLiq[0].liquidationDue).toLowerCase() + ')',
        cta: 'Open queue', route: '#/finance/liquidation'
      });
    }

    /* SDO submissions */
    const pendingSubs = list('submissions').filter(function (s) { return !s.submittedDate; });
    const overSubs = U.sortBy(pendingSubs.filter(function (s) { return s.dueDate && s.dueDate < today; }), function (s) { return s.dueDate; });
    if (overSubs.length) {
      items.push({
        key: 'subs-overdue', tone: 'danger', icon: 'send', count: overSubs.length, sort: 3,
        title: overSubs.length + ' SDO ' + U.plural(overSubs.length, 'submission') + ' overdue',
        meta: overSubs[0].title + (overSubs.length > 1 ? ' (+' + (overSubs.length - 1) + ' more)' : ''),
        cta: 'View submissions', route: '#/finance/submissions'
      });
    }
    const soonSubs = U.sortBy(pendingSubs.filter(function (s) { return s.dueDate && s.dueDate >= today && s.dueDate <= soon; }), function (s) { return s.dueDate; });
    if (soonSubs.length) {
      items.push({
        key: 'subs-soon', tone: 'warn', icon: 'calendar', count: soonSubs.length, sort: 6,
        title: soonSubs.length + ' SDO ' + U.plural(soonSubs.length, 'submission') + ' due within 7 days',
        meta: soonSubs[0].title + ' — ' + U.relativeDay(soonSubs[0].dueDate).toLowerCase(),
        cta: 'View submissions', route: '#/finance/submissions'
      });
    }

    /* Leave awaiting action */
    const pendingLeaves = U.sortBy(I.pendingLeaves(), function (l) { return l.startDate || '9999-12-31'; });
    if (pendingLeaves.length) {
      const urgent = pendingLeaves.some(function (l) { return l.startDate && l.startDate <= today; });
      items.push({
        key: 'leaves-pending', tone: urgent ? 'danger' : 'warn', icon: 'userCheck', count: pendingLeaves.length, sort: urgent ? 4 : 7,
        title: pendingLeaves.length + ' leave ' + U.plural(pendingLeaves.length, 'application') + ' awaiting action',
        meta: I.employeeName(pendingLeaves[0].employeeId) + ' — ' + pendingLeaves[0].leaveType + ' (' + pendingLeaves[0].status + ')' + (pendingLeaves.length > 1 ? ' (+' + (pendingLeaves.length - 1) + ' more)' : ''),
        cta: 'Review leave', route: '#/personnel/leave'
      });
    }

    /* Agency follow-ups */
    const agOpen = list('agencyRequests').filter(function (a) { return a.status !== 'Completed' && a.dueDate; });
    const agOver = U.sortBy(agOpen.filter(function (a) { return a.dueDate < today; }), function (a) { return a.dueDate; });
    if (agOver.length) {
      items.push({
        key: 'agency-overdue', tone: 'danger', icon: 'building', count: agOver.length, sort: 8,
        title: agOver.length + ' agency ' + U.plural(agOver.length, 'follow-up') + ' overdue',
        meta: agOver[0].agency + ' — ' + agOver[0].subject,
        cta: 'Open agency log', route: '#/personnel/agencies'
      });
    }
    const agSoon = U.sortBy(agOpen.filter(function (a) { return a.dueDate >= today && a.dueDate <= soon; }), function (a) { return a.dueDate; });
    if (agSoon.length) {
      items.push({
        key: 'agency-soon', tone: 'warn', icon: 'building', count: agSoon.length, sort: 9,
        title: agSoon.length + ' agency ' + U.plural(agSoon.length, 'follow-up') + ' due within 7 days',
        meta: agSoon[0].agency + ' — ' + agSoon[0].subject,
        cta: 'Open agency log', route: '#/personnel/agencies'
      });
    }

    /* Deliveries awaiting inspection */
    const delivered = list('procurements').filter(function (p) { return p.stage === 'Delivered'; });
    if (delivered.length) {
      items.push({
        key: 'proc-delivered', tone: 'warn', icon: 'truck', count: delivered.length, sort: 10,
        title: delivered.length + ' ' + U.plural(delivered.length, 'delivery', 'deliveries') + ' awaiting inspection',
        meta: delivered[0].prNo + ' — ' + delivered[0].title + (delivered.length > 1 ? ' (+' + (delivered.length - 1) + ' more)' : ''),
        cta: 'Open procurement', route: '#/property/procurement'
      });
    }

    /* Stock at or below reorder point */
    const low = list('inventory').filter(function (i) { return U.num(i.onHand) <= U.num(i.reorderPoint); });
    if (low.length) {
      const out = low.filter(function (i) { return U.num(i.onHand) <= 0; });
      items.push({
        key: 'stock-low', tone: out.length ? 'danger' : 'warn', icon: 'package', count: low.length, sort: 11,
        title: low.length + ' ' + U.plural(low.length, 'item') + ' at or below reorder point' + (out.length ? ' (' + out.length + ' out of stock)' : ''),
        meta: low.slice(0, 2).map(function (i) { return i.name; }).join(' · ') + (low.length > 2 ? ' +' + (low.length - 2) + ' more' : ''),
        cta: 'View inventory', route: '#/property/inventory'
      });
    }

    return items.sort(function (a, b) { return a.sort - b.sort; });
  };

  I.attentionCount = function (items) {
    return U.sum(items || I.buildAttention(), function (a) { return a.count || 1; });
  };

  I.operationsCheck = function () {
    const checks = [];
    const emps = I.activeEmployees();
    const files = I.filesSummary();
    const today = U.todayISO();

    if (emps.length) {
      checks.push({ key: 'files', label: '201 files fully complete', done: files.complete, total: files.total, pct: files.completePct, route: '#/personnel/files', icon: 'folderCheck' });
      const dtr = I.dtrSummary();
      checks.push({ key: 'dtr', label: 'DTRs submitted this month', done: dtr.submittedThisMonth, total: dtr.active, pct: U.pct(dtr.submittedThisMonth, dtr.active), route: '#/personnel/dtr', icon: 'clock' });
    }

    const leaves = list('leaves').filter(function (l) { return l.status !== 'Draft' && l.status !== 'Cancelled'; });
    if (leaves.length) {
      const acted = leaves.filter(function (l) { return l.status === 'Approved' || l.status === 'Disapproved'; }).length;
      checks.push({ key: 'leave', label: 'Leave applications acted on', done: acted, total: leaves.length, pct: U.pct(acted, leaves.length), route: '#/personnel/leave', icon: 'userCheck' });
    }

    const queue = I.liquidationQueue();
    const withDue = list('disbursements').filter(function (d) { return ['Disbursed', 'Liquidated', 'Submitted'].indexOf(d.stage) !== -1; });
    if (withDue.length) {
      const overdue = withDue.filter(function (d) { return d.stage === 'Disbursed' && d.liquidationDue && d.liquidationDue < today; }).length;
      const onTrack = withDue.length - overdue;
      checks.push({ key: 'liquidations', label: 'Liquidations current', done: onTrack, total: withDue.length, pct: U.pct(onTrack, withDue.length), route: '#/finance/liquidation', icon: 'receipt' });
    }

    const subs = I.submissionSummary();
    if (subs.total) {
      const onTrackSubs = subs.total - subs.overdue;
      checks.push({ key: 'submissions', label: 'SDO submissions on track', done: onTrackSubs, total: subs.total, pct: U.pct(onTrackSubs, subs.total), route: '#/finance/submissions', icon: 'send' });
    }

    const inv = I.inventorySummary();
    if (inv.total) {
      checks.push({ key: 'stock', label: 'Stock above reorder point', done: inv.aboveCount, total: inv.total, pct: U.pct(inv.aboveCount, inv.total), route: '#/property/inventory', icon: 'package' });
    }

    const score = checks.length ? Math.round(U.sum(checks, function (c) { return c.pct; }) / checks.length) : 0;
    checks.forEach(function (c) {
      c.tone = c.pct >= 85 ? 'green' : c.pct >= 65 ? 'amber' : 'red';
      c.color = c.tone === 'green' ? 'var(--green)' : c.tone === 'amber' ? 'var(--amber)' : 'var(--red)';
    });
    return { checks: checks, score: score, tone: score >= 85 ? 'green' : score >= 65 ? 'amber' : (checks.length ? 'red' : 'gray') };
  };

  I.dashboardKpis = function () {
    const year = U.currentYear();
    const emps = I.activeEmployees();
    const files = I.filesSummary();
    const leaves = I.leaveSummary();
    const proc = I.procurementSummary();
    const inv = I.inventorySummary();
    const fin = I.financeSummary(year);
    const tasks = I.taskSummary();
    const next = I.nextDeadline();
    const disbStages = ['Disbursed', 'Liquidated', 'Submitted'];
    const disbWithDue = list('disbursements').filter(function (d) { return disbStages.indexOf(d.stage) !== -1; });
    const overdueLiqAll = I.liquidationQueue().filter(function (d) { return d.overdue; }).length;
    const totalProc = proc.total;
    const taskClosedPct = U.pct(tasks.done, tasks.total);
    return {
      year: year,
      employees: { active: emps.length, filesComplete: files.complete, filesPct: files.completePct, filesAvg: files.total ? Math.round(U.sum(files.rows, function (r) { return r.stats.pct; }) / files.total) : 0, pendingLeaves: leaves.pending.length },
      property: { active: proc.active, activeValue: proc.activeValue, lowStock: inv.lowCount, outOfStock: inv.outCount, delivered: proc.delivered, completed: proc.completed, total: totalProc, donePct: U.pct(proc.completed, totalProc) },
      finance: { totalBudget: fin.totalBudget, utilized: fin.totalUtilized, available: fin.totalAvailable, utilPct: fin.utilPct, overdueLiq: fin.overdueCount, overdueLiqAll: overdueLiqAll, unliquidatedAmount: fin.unliquidatedAmount },
      tasks: { open: tasks.open, overdue: tasks.overdue, dueSoon: tasks.dueSoon, done: tasks.done, total: tasks.total, donePct: taskClosedPct, next: next, disbWithDue: disbWithDue.length }
    };
  };

  I.navBadges = function () {
    const tasks = I.taskSummary();
    const leaves = I.pendingLeaves().length;
    const inv = I.inventorySummary();
    const subs = I.submissionSummary();
    const liqOver = I.liquidationQueue().filter(function (d) { return d.overdue; }).length;
    return {
      overview: 0,
      personnel: leaves,
      property: inv.lowCount,
      finance: liqOver + subs.overdue,
      tasks: tasks.overdue
    };
  };

  /* ----- Planners ----- */
  I.maternityPlanner = function (start, solo) {
    const s = U.parseDate(start);
    if (!s) return null;
    const days = solo ? 120 : 105;
    return {
      start: U.toISO(s),
      days: days,
      end: U.addDays(start, days - 1),
      returnDate: U.addDays(start, days),
      solo: !!solo
    };
  };

  I.stepPlanner = function (lastDate, intervalYears) {
    const last = U.parseDate(lastDate);
    if (!last) return null;
    const years = U.num(intervalYears, 3) > 0 ? U.num(intervalYears, 3) : 3;
    const months = Math.max(1, Math.round(years * 12));
    const next = U.addMonths(lastDate, months);
    const days = U.daysFromToday(next);
    return {
      lastDate: U.toISO(last),
      years: years,
      next: next,
      days: days,
      eligible: days <= 0
    };
  };

  function bmpEstimate(amc, years) {
    /* RA 8291 Sec. 9: 37.5% of revalued AMC + 2.5% of revalued AMC per year over 15; cap 90% of AMC. */
    const a = U.num(amc);
    const ramc = (1.7 * Math.min(a, 1000)) + Math.max(0, a - 1000);
    let bmp = 0.375 * ramc + 0.025 * ramc * Math.max(0, years - 15);
    bmp = Math.min(bmp, 0.9 * a);
    bmp = Math.max(bmp, 1300);
    return bmp;
  }

  I.retirementPlanner = function (input) {
    const dob = U.parseDate(input.dob);
    const appt = U.parseDate(input.appointment);
    const amc = U.num(input.amc);
    const today = U.todayISO();
    if (!dob || !appt || !(amc > 0)) return null;
    if (U.toISO(dob) > today || U.toISO(appt) > today) return null;
    if (U.diffDays(U.toISO(dob), U.toISO(appt)) < 0) return null;

    const age60 = U.addYears(U.toISO(dob), 60);
    const age65 = U.addYears(U.toISO(dob), 65);
    const appt15 = U.addYears(U.toISO(appt), 15);
    const optionalDate = age60 > appt15 ? age60 : appt15;
    const yearsAt65 = U.yearsBetween(U.toISO(appt), age65);
    const compulsoryDate = yearsAt65 >= 15 ? age65 : appt15;
    const compulsoryNote = yearsAt65 >= 15 ? '' : 'Less than 15 years of service at 65; the law allows continuing until 15 years under Civil Service rules.';

    const make = function (date) {
      const years = U.yearsBetween(U.toISO(appt), date);
      const bmp = bmpEstimate(amc, years);
      return { date: date, years: years, bmp: bmp, lump: bmp * 60, cash: bmp * 18 };
    };
    const opt = make(optionalDate);
    const comp = make(compulsoryDate);
    return {
      dob: U.toISO(dob),
      appointment: U.toISO(appt),
      amc: amc,
      ageNow: Math.floor(U.yearsBetween(U.toISO(dob), today)),
      serviceNow: U.yearsBetween(U.toISO(appt), today),
      optionalDate: optionalDate,
      compulsoryDate: compulsoryDate,
      compulsoryNote: compulsoryNote,
      eligibleNow: optionalDate <= today,
      optional: opt,
      compulsory: comp,
      revaluedAmc: (1.7 * Math.min(amc, 1000)) + Math.max(0, amc - 1000)
    };
  };

  AO.Insights = I;
})();
