/* AO Desk — form field builders, record editors, and CRUD actions */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const C = AO.Constants;
  const I = AO.Insights;
  const F = {};
  AO.Form = F;
  AO.actions = AO.actions || {};

  function S() { return AO.Store.state; }
  function esc(v) { return U.esc(v); }
  function val(v, fallback) { return v === undefined || v === null ? (fallback === undefined ? '' : fallback) : v; }
  function trim(v) { return String(v === undefined || v === null ? '' : v).trim(); }

  /* ---------- Field builders ---------- */

  function fieldWrap(o, control) {
    const id = o.id || ('f-' + o.name);
    const wide = o.span === 2 ? ' field--wide' : '';
    const hint = o.hint ? '<span class="hint"' + (o.hintId ? ' id="' + esc(o.hintId) + '"' : '') + '>' + esc(o.hint) + '</span>' : '';
    return '<label class="field' + wide + '" for="' + esc(id) + '">' +
      (o.label ? '<span class="field-label">' + esc(o.label) + (o.required ? ' <em>*</em>' : '') + '</span>' : '') +
      control + hint +
      '</label>';
  }

  function inputAttrs(o) {
    let a = '';
    if (o.placeholder) a += ' placeholder="' + esc(o.placeholder) + '"';
    if (o.required) a += ' required';
    if (o.min !== undefined && o.min !== null && o.min !== '') a += ' min="' + esc(o.min) + '"';
    if (o.max !== undefined && o.max !== null && o.max !== '') a += ' max="' + esc(o.max) + '"';
    if (o.step !== undefined && o.step !== null && o.step !== '') a += ' step="' + esc(o.step) + '"';
    if (o.list) a += ' list="' + esc(o.list) + '"';
    if (o.inputmode) a += ' inputmode="' + esc(o.inputmode) + '"';
    if (o.autofocus) a += ' autofocus';
    return a;
  }

  F.input = function (o) {
    const id = o.id || ('f-' + o.name);
    const type = o.type || 'text';
    const control = '<input class="input" id="' + esc(id) + '" name="' + esc(o.name) + '" type="' + esc(type) + '" value="' + esc(val(o.value)) + '" autocomplete="off"' + inputAttrs(o) + '>';
    return fieldWrap(o, control);
  };

  F.textarea = function (o) {
    const id = o.id || ('f-' + o.name);
    const control = '<textarea class="textarea" id="' + esc(id) + '" name="' + esc(o.name) + '" rows="' + (o.rows || 3) + '" autocomplete="off"' + inputAttrs(o) + '>' + esc(val(o.value)) + '</textarea>';
    return fieldWrap(o, control);
  };

  F.select = function (o) {
    const id = o.id || ('f-' + o.name);
    const options = o.options || [];
    const current = val(o.value);
    let html = '';
    if (o.placeholder !== false) {
      html += '<option value="">' + esc(o.placeholder || 'Select…') + '</option>';
    }
    (options || []).forEach(function (opt) {
      const value = typeof opt === 'string' ? opt : opt.value;
      const label = typeof opt === 'string' ? opt : opt.label;
      html += '<option value="' + esc(value) + '"' + (String(value) === String(current) ? ' selected' : '') + '>' + esc(label) + '</option>';
    });
    const control = '<select class="select" id="' + esc(id) + '" name="' + esc(o.name) + '"' + (o.required ? ' required' : '') + '>' + html + '</select>';
    return fieldWrap(o, control);
  };

  F.grid = function (fields) {
    return '<div class="form-grid">' + fields.join('') + '</div>';
  };

  F.note = function (html, tone) {
    return '<div class="note note--' + (tone || 'info') + '">' + (tone === 'info' || !tone ? AO.icon('info', 18) : AO.icon('alertTriangle', 18)) + '<div>' + html + '</div></div>';
  };

  /* ---------- Shared helpers ---------- */

  function fdVal(fd, name) { return trim(fd.get(name)); }
  function fdNum(fd, name) { const n = Number(fd.get(name)); return Number.isFinite(n) ? n : 0; }
  function fdInt(fd, name) { const n = parseInt(fd.get(name), 10); return Number.isFinite(n) ? n : 0; }
  function fail(message, field) { AO.app.formError(message, field); return false; }

  function upsert(collection, record) {
    const arr = S()[collection];
    const idx = arr.findIndex(function (x) { return x.id === record.id; });
    if (idx >= 0) arr[idx] = record; else arr.unshift(record);
  }

  function employeeOptions() {
    return (S().employees || []).slice().sort(function (a, b) { return U.byName(a.name, b.name); }).map(function (e) {
      return { value: e.id, label: e.name + (e.position ? ' — ' + e.position : '') };
    });
  }

  function inventoryOptions(editing) {
    return (S().inventory || []).slice().sort(function (a, b) { return U.byName(a.name, b.name); }).map(function (it) {
      let available = U.num(it.onHand);
      if (editing && editing.itemId === it.id) available += U.num(editing.quantity);
      return { value: it.id, label: it.name + ' — ' + available + ' ' + (it.unit || 'unit') + ' available' };
    });
  }

  function nextNo(items, field, prefix, pad, minStart) {
    let max = (minStart || 0) - 1;
    (items || []).forEach(function (item) {
      const s = String(item[field] || '');
      if (s.indexOf(prefix) === 0) {
        const m = s.slice(prefix.length).match(/^(\d+)/);
        if (m) max = Math.max(max, parseInt(m[1], 10));
      }
    });
    return prefix + String(max + 1).padStart(pad || 3, '0');
  }

  function optionLabel(list, value) { return list.indexOf(value) !== -1 ? value : (list[0] || ''); }

  AO.Editors = {};

  /* =========================================================
     Employees & 201 files
     ========================================================= */

  AO.Editors.openEmployee = function (id) {
    const cur = id ? I.employee(id) : null;
    const nextEmpNo = nextNo(S().employees, 'empNo', 'EMP-', 3, 1);
    const e = cur || {
      empNo: nextEmpNo, name: '', position: '', employmentStatus: 'Permanent', dateHired: U.todayISO(),
      salaryGrade: '', step: '', email: '', phone: '', notes: ''
    };
    const body = F.grid([
      F.input({ label: 'Employee number', name: 'empNo', value: e.empNo, placeholder: 'EMP-011' }),
      F.select({ label: 'Employment status', name: 'employmentStatus', options: C.EMPLOYMENT_STATUSES, value: optionLabel(C.EMPLOYMENT_STATUSES, e.employmentStatus) }),
      F.input({ label: 'Full name', name: 'name', value: e.name, required: true, placeholder: 'e.g. Maria Clara R. Santos', span: 2 }),
      F.input({ label: 'Position / designation', name: 'position', value: e.position, required: true, placeholder: 'e.g. Teacher III' }),
      F.input({ label: 'Date hired / appointed', name: 'dateHired', type: 'date', value: e.dateHired }),
      F.input({ label: 'Salary grade', name: 'salaryGrade', type: 'number', value: e.salaryGrade, min: 1, max: 33, step: 1, placeholder: 'e.g. 13' }),
      F.input({ label: 'Step', name: 'step', type: 'number', value: e.step, min: 1, max: 8, step: 1, placeholder: 'e.g. 3' }),
      F.input({ label: 'Email address', name: 'email', type: 'email', value: e.email, placeholder: 'name@school.example.ph' }),
      F.input({ label: 'Contact number', name: 'phone', value: e.phone, placeholder: '0917 000 0000' }),
      F.textarea({ label: 'Notes', name: 'notes', value: e.notes, rows: 2, span: 2, placeholder: 'Optional remarks — designation, advisership, reminders…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit employee' : 'Add employee',
      subtitle: cur ? 'Update the personnel record. The 201 checklist is managed separately.' : 'Create the personnel record first; you can tick off 201 file requirements next.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Add employee',
      onSubmit: function (fd) {
        const name = fdVal(fd, 'name');
        const position = fdVal(fd, 'position');
        const email = fdVal(fd, 'email');
        const sg = fdVal(fd, 'salaryGrade');
        const step = fdVal(fd, 'step');
        if (!name) return fail('Please enter the employee’s full name.', 'name');
        if (!position) return fail('Please enter the position or designation.', 'position');
        if (sg && (fdNum(fd, 'salaryGrade') < 1 || fdNum(fd, 'salaryGrade') > 33)) return fail('Salary grade should be between 1 and 33.', 'salaryGrade');
        if (step && (fdNum(fd, 'step') < 1 || fdNum(fd, 'step') > 8)) return fail('Step should be between 1 and 8.', 'step');
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email address or leave it blank.', 'email');
        const record = {
          id: cur ? cur.id : U.uid('emp'),
          empNo: fdVal(fd, 'empNo'),
          name: name,
          position: position,
          employmentStatus: fdVal(fd, 'employmentStatus') || 'Permanent',
          dateHired: fdVal(fd, 'dateHired'),
          salaryGrade: sg ? fdInt(fd, 'salaryGrade') : '',
          step: step ? fdInt(fd, 'step') : '',
          email: email,
          phone: fdVal(fd, 'phone'),
          notes: fdVal(fd, 'notes'),
          docs: cur ? (cur.docs || {}) : {}
        };
        upsert('employees', record);
        AO.app.commit(cur ? 'Employee record updated.' : 'Employee added. Open the 201 checklist to track requirements.', cur ? 'info' : 'success');
        return false;
      }
    });
  };

  AO.actions['employee-new'] = function () { AO.Editors.openEmployee(null); };
  AO.actions['employee-edit'] = function (el) { AO.Editors.openEmployee(el.dataset.id); };

  AO.actions['employee-delete'] = function (el) {
    const emp = I.employee(el.dataset.id);
    if (!emp) return;
    const deps = I.employeeDependencies(emp.id);
    AO.app.confirm({
      title: 'Delete employee record?',
      message: 'Remove “' + emp.name + '” from the personnel roster?' + (deps.length ? ' This will also remove linked records: ' + deps.join(', ') + '.' : ' The 201 checklist for this employee will be removed as well.'),
      confirmLabel: 'Delete employee', tone: 'danger', icon: 'trash',
      onConfirm: function () {
        const id = emp.id;
        S().employees = S().employees.filter(function (e) { return e.id !== id; });
        ['dtr', 'leaves', 'benefitCases', 'agencyRequests'].forEach(function (name) {
          S()[name] = S()[name].filter(function (x) { return x.employeeId !== id; });
        });
        AO.app.commit('Employee and linked records removed.', 'info');
      }
    });
  };

  /* =========================================================
     DTR
     ========================================================= */

  AO.Editors.openDtr = function (id) {
    const cur = id ? I.find(S().dtr, id) : null;
    const d = cur || {
      employeeId: '', month: U.currentMonth(), daysWorked: 22, tardiness: 0, undertime: 0,
      absences: 0, leaveDays: 0, status: 'For Consolidation', remarks: ''
    };
    const body = F.grid([
      F.select({ label: 'Employee', name: 'employeeId', options: employeeOptions(), value: d.employeeId, required: true, placeholder: 'Select employee…', span: 2 }),
      F.input({ label: 'Month', name: 'month', type: 'month', value: d.month, required: true }),
      F.select({ label: 'Status', name: 'status', options: ['For Consolidation', 'For Signature', 'Submitted'], value: d.status, required: true }),
      F.input({ label: 'Days worked', name: 'daysWorked', type: 'number', value: d.daysWorked, min: 0, max: 31, step: 0.5, required: true }),
      F.input({ label: 'Tardiness (minutes)', name: 'tardiness', type: 'number', value: d.tardiness, min: 0, step: 1 }),
      F.input({ label: 'Undertime (minutes)', name: 'undertime', type: 'number', value: d.undertime, min: 0, step: 1 }),
      F.input({ label: 'Absences (days)', name: 'absences', type: 'number', value: d.absences, min: 0, step: 0.5 }),
      F.input({ label: 'Leave days (with pay)', name: 'leaveDays', type: 'number', value: d.leaveDays, min: 0, step: 0.5 }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: d.remarks, rows: 2, span: 2, placeholder: 'Optional — e.g. for signature, awaiting submission…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit DTR record' : 'Add DTR record',
      subtitle: 'Encode the monthly daily time record summary for one employee. Only one record per employee per month is needed.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Add DTR record',
      onSubmit: function (fd) {
        const employeeId = fdVal(fd, 'employeeId');
        const month = fdVal(fd, 'month');
        if (!employeeId) return fail('Please select an employee.', 'employeeId');
        if (!month) return fail('Please choose the month covered by this DTR.', 'month');
        const duplicate = S().dtr.some(function (x) { return x.employeeId === employeeId && x.month === month && (!cur || x.id !== cur.id); });
        if (duplicate) return fail('A DTR entry for this employee and month already exists. Edit that record instead.', 'employeeId');
        if (fdVal(fd, 'daysWorked') === '' || fdNum(fd, 'daysWorked') < 0 || fdNum(fd, 'daysWorked') > 31) return fail('Days worked should be between 0 and 31.', 'daysWorked');
        ['tardiness', 'undertime', 'absences', 'leaveDays'].forEach(function (k) {
          if (fdNum(fd, k) < 0) fd.set(k, '0');
        });
        const record = {
          id: cur ? cur.id : U.uid('dtr'),
          employeeId: employeeId, month: month,
          daysWorked: fdNum(fd, 'daysWorked'), tardiness: fdNum(fd, 'tardiness'), undertime: fdNum(fd, 'undertime'),
          absences: fdNum(fd, 'absences'), leaveDays: fdNum(fd, 'leaveDays'),
          status: fdVal(fd, 'status') || 'For Consolidation', remarks: fdVal(fd, 'remarks')
        };
        if (record.tardiness < 0 || record.undertime < 0 || record.absences < 0 || record.leaveDays < 0) {
          return fail('Tardiness, undertime, absences, and leave days cannot be negative.', 'tardiness');
        }
        upsert('dtr', record);
        if (!cur || AO.ui.filters.dtrMonth !== 'all') AO.ui.filters.dtrMonth = record.month;
        AO.app.commit(cur ? 'DTR record updated.' : 'DTR record added.', 'success');
        return false;
      }
    });
  };

  AO.actions['dtr-new'] = function () { AO.Editors.openDtr(null); };
  AO.actions['dtr-edit'] = function (el) { AO.Editors.openDtr(el.dataset.id); };
  AO.actions['dtr-delete'] = function (el) {
    const rec = I.find(S().dtr, el.dataset.id);
    if (!rec) return;
    const emp = I.employee(rec.employeeId);
    AO.app.confirm({
      title: 'Delete DTR record?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete record',
      message: 'Remove the ' + U.monthLabel(rec.month) + ' DTR record of ' + (emp ? emp.name : 'this employee') + '?',
      onConfirm: function () {
        S().dtr = S().dtr.filter(function (x) { return x.id !== rec.id; });
        AO.app.commit('DTR record deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Leave
     ========================================================= */

  function syncLeaveForm(form, changed) {
    const typeEl = form.elements['leaveType'];
    const startEl = form.elements['startDate'];
    const endEl = form.elements['endDate'];
    const daysEl = form.elements['days'];
    const hintEl = form.querySelector('#leave-days-hint');
    if (!typeEl || !startEl || !endEl || !daysEl || !hintEl) return;
    const type = typeEl.value;
    const start = startEl.value, end = endEl.value;
    let auto = 0;
    if (start && end) {
      const diff = U.diffDays(start, end);
      if (diff !== null && diff >= 0) auto = I.leaveDaysAuto(type, start, end);
    }
    if (changed !== 'days') {
      daysEl.value = auto > 0 ? String(auto) : '';
      if (changed === 'startDate' && start && end && end < start) {
        endEl.value = start;
        auto = I.leaveDaysAuto(type, start, start);
        daysEl.value = String(auto);
      }
    }
    let text = '';
    if (start && end) {
      if (U.diffDays(start, end) < 0) text = 'End date is before the start date. ';
      else text = auto + ' ' + U.plural(auto, 'day') + ' counted automatically for ' + type + '. ';
    }
    hintEl.textContent = text + I.leaveModeHint(type);
  }

  AO.Editors.openLeave = function (id) {
    const cur = id ? I.find(S().leaves, id) : null;
    const lv = cur || {
      employeeId: '', leaveType: 'Vacation Leave', startDate: U.todayISO(), endDate: U.todayISO(), days: 1,
      payType: 'With Pay', status: 'Filed', filedDate: U.todayISO(), remarks: ''
    };
    const body = F.grid([
      F.select({ label: 'Employee', name: 'employeeId', options: employeeOptions(), value: lv.employeeId, required: true, placeholder: 'Select employee…', span: 2 }),
      F.select({ label: 'Leave type', name: 'leaveType', options: C.LEAVE_TYPES.map(function (t) { return t.value; }), value: optionLabel(C.LEAVE_TYPE_VALUES, lv.leaveType), required: true }),
      F.select({ label: 'Pay type', name: 'payType', options: C.PAY_TYPES, value: optionLabel(C.PAY_TYPES, lv.payType), required: true }),
      F.input({ label: 'Start date', name: 'startDate', type: 'date', value: lv.startDate, required: true }),
      F.input({ label: 'End date', name: 'endDate', type: 'date', value: lv.endDate, required: true }),
      F.input({ label: 'Number of days', name: 'days', type: 'number', value: lv.days, min: 0.5, step: 0.5, required: true, hint: I.leaveModeHint(lv.leaveType), hintId: 'leave-days-hint' }),
      F.select({ label: 'Status', name: 'status', options: C.LEAVE_STATUSES, value: optionLabel(C.LEAVE_STATUSES, lv.status), required: true }),
      F.input({ label: 'Date filed', name: 'filedDate', type: 'date', value: lv.filedDate }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: lv.remarks, rows: 2, span: 2, placeholder: 'Optional — attachments, action taken, etc.' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit leave application' : 'Record leave application',
      subtitle: 'Days are counted automatically from the dates and leave type — you can still adjust the days field when needed.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Save leave application',
      onMount: function (form) { syncLeaveForm(form, 'mount'); },
      onInput: function (form, e) {
        if (['leaveType', 'startDate', 'endDate', 'days'].indexOf(e.target.name) !== -1) syncLeaveForm(form, e.target.name);
      },
      onSubmit: function (fd) {
        const employeeId = fdVal(fd, 'employeeId');
        const leaveType = fdVal(fd, 'leaveType');
        const startDate = fdVal(fd, 'startDate');
        const endDate = fdVal(fd, 'endDate');
        const days = fdNum(fd, 'days');
        if (!employeeId) return fail('Please select an employee.', 'employeeId');
        if (!leaveType) return fail('Please select a leave type.', 'leaveType');
        if (!startDate || !endDate) return fail('Please enter both the start and end dates.', startDate ? 'endDate' : 'startDate');
        if (U.diffDays(startDate, endDate) < 0) return fail('The end date cannot be earlier than the start date.', 'endDate');
        if (!(days > 0)) return fail('Please enter the number of leave days.', 'days');
        const record = {
          id: cur ? cur.id : U.uid('lv'),
          employeeId: employeeId, leaveType: leaveType, startDate: startDate, endDate: endDate, days: days,
          payType: fdVal(fd, 'payType') || 'With Pay', status: fdVal(fd, 'status') || 'Filed',
          filedDate: fdVal(fd, 'filedDate'), remarks: fdVal(fd, 'remarks')
        };
        upsert('leaves', record);
        AO.app.commit(cur ? 'Leave application updated.' : 'Leave application recorded.', 'success');
        return false;
      }
    });
  };

  AO.actions['leave-new'] = function () { AO.Editors.openLeave(null); };
  AO.actions['leave-edit'] = function (el) { AO.Editors.openLeave(el.dataset.id); };
  AO.actions['leave-delete'] = function (el) {
    const lv = I.find(S().leaves, el.dataset.id);
    if (!lv) return;
    AO.app.confirm({
      title: 'Delete leave application?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete application',
      message: 'Remove the ' + lv.leaveType + ' application of ' + I.employeeName(lv.employeeId) + ' (' + U.fmtDate(lv.startDate) + ')?',
      onConfirm: function () {
        S().leaves = S().leaves.filter(function (x) { return x.id !== lv.id; });
        AO.app.commit('Leave application deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Benefit cases
     ========================================================= */

  AO.Editors.openBenefit = function (id, preset) {
    const cur = id ? I.find(S().benefitCases, id) : null;
    const b = cur || Object.assign({ type: 'Maternity', employeeId: '', summary: '', targetDate: U.addDays(U.todayISO(), 14), status: 'For Computation', agency: 'HRMO / Division', notes: '' }, preset || {});
    const body = F.grid([
      F.select({ label: 'Benefit type', name: 'type', options: C.BENEFIT_TYPES, value: optionLabel(C.BENEFIT_TYPES, b.type), required: true }),
      F.select({ label: 'Employee', name: 'employeeId', options: employeeOptions(), value: b.employeeId, required: true, placeholder: 'Select employee…' }),
      F.input({ label: 'Summary / purpose', name: 'summary', value: b.summary, required: true, span: 2, placeholder: 'e.g. Maternity leave — 105 days; step increment eligibility; optional retirement' }),
      F.input({ label: 'Target / filing date', name: 'targetDate', type: 'date', value: b.targetDate }),
      F.select({ label: 'Status', name: 'status', options: C.BENEFIT_STATUSES, value: optionLabel(C.BENEFIT_STATUSES, b.status), required: true }),
      F.select({ label: 'Coordinating office', name: 'agency', options: C.BENEFIT_AGENCIES, value: optionLabel(C.BENEFIT_AGENCIES, b.agency) }),
      F.textarea({ label: 'Notes / next steps', name: 'notes', value: b.notes, rows: 3, span: 2, placeholder: 'Requirements to complete, documents to follow up, reminders…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit benefit case' : 'Add benefit case',
      subtitle: 'Track maternity, step increment, and retirement actions so nothing slips through the cracks.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Add benefit case',
      onSubmit: function (fd) {
        const employeeId = fdVal(fd, 'employeeId');
        const summary = fdVal(fd, 'summary');
        if (!employeeId) return fail('Please select an employee.', 'employeeId');
        if (!summary) return fail('Please enter a short summary of this benefit case.', 'summary');
        const record = {
          id: cur ? cur.id : U.uid('ben'),
          type: fdVal(fd, 'type') || 'Maternity', employeeId: employeeId, summary: summary,
          targetDate: fdVal(fd, 'targetDate'), status: fdVal(fd, 'status') || 'For Computation',
          agency: fdVal(fd, 'agency') || 'HRMO / Division', notes: fdVal(fd, 'notes')
        };
        upsert('benefitCases', record);
        AO.app.commit(cur ? 'Benefit case updated.' : 'Benefit case added.', 'success');
        return false;
      }
    });
  };

  AO.actions['benefit-new'] = function () { AO.Editors.openBenefit(null); };
  AO.actions['benefit-edit'] = function (el) { AO.Editors.openBenefit(el.dataset.id); };
  AO.actions['benefit-delete'] = function (el) {
    const b = I.find(S().benefitCases, el.dataset.id);
    if (!b) return;
    AO.app.confirm({
      title: 'Delete benefit case?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete case',
      message: 'Remove the ' + b.type + ' case for ' + I.employeeName(b.employeeId) + '?',
      onConfirm: function () {
        S().benefitCases = S().benefitCases.filter(function (x) { return x.id !== b.id; });
        AO.app.commit('Benefit case deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Agency requests
     ========================================================= */

  AO.Editors.openAgency = function (id) {
    const cur = id ? I.find(S().agencyRequests, id) : null;
    const a = cur || { agency: 'GSIS', employeeId: '', subject: '', referenceNo: '', dueDate: U.addDays(U.todayISO(), 7), status: 'Pending', remarks: '' };
    const body = F.grid([
      F.select({ label: 'Agency', name: 'agency', options: C.AGENCIES, value: optionLabel(C.AGENCIES, a.agency), required: true }),
      F.select({ label: 'Employee (optional)', name: 'employeeId', options: employeeOptions(), value: a.employeeId, placeholder: 'Not linked to an employee' }),
      F.input({ label: 'Subject / request', name: 'subject', value: a.subject, required: true, span: 2, placeholder: 'e.g. Service record verification for step increment' }),
      F.input({ label: 'Reference number', name: 'referenceNo', value: a.referenceNo, placeholder: 'Agency reference or tracking number' }),
      F.input({ label: 'Follow-up / due date', name: 'dueDate', type: 'date', value: a.dueDate }),
      F.select({ label: 'Status', name: 'status', options: C.AGENCY_STATUSES, value: optionLabel(C.AGENCY_STATUSES, a.status), required: true }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: a.remarks, rows: 2, span: 2, placeholder: 'Optional — requirements submitted, person contacted, next steps…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit agency request' : 'Log agency request',
      subtitle: 'Keep GSIS, PhilHealth, Pag-IBIG, and other coordination requests in one follow-up log.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Log request',
      onSubmit: function (fd) {
        const subject = fdVal(fd, 'subject');
        if (!subject) return fail('Please enter the subject or request.', 'subject');
        const record = {
          id: cur ? cur.id : U.uid('ag'),
          agency: fdVal(fd, 'agency') || 'GSIS', employeeId: fdVal(fd, 'employeeId'), subject: subject,
          referenceNo: fdVal(fd, 'referenceNo'), dueDate: fdVal(fd, 'dueDate'),
          status: fdVal(fd, 'status') || 'Pending', remarks: fdVal(fd, 'remarks')
        };
        upsert('agencyRequests', record);
        AO.app.commit(cur ? 'Agency request updated.' : 'Agency request logged.', 'success');
        return false;
      }
    });
  };

  AO.actions['agency-new'] = function () { AO.Editors.openAgency(null); };
  AO.actions['agency-edit'] = function (el) { AO.Editors.openAgency(el.dataset.id); };
  AO.actions['agency-delete'] = function (el) {
    const a = I.find(S().agencyRequests, el.dataset.id);
    if (!a) return;
    AO.app.confirm({
      title: 'Delete agency request?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete request',
      message: 'Remove the ' + a.agency + ' request “' + a.subject + '” from the follow-up log?',
      onConfirm: function () {
        S().agencyRequests = S().agencyRequests.filter(function (x) { return x.id !== a.id; });
        AO.app.commit('Agency request deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Procurement
     ========================================================= */

  AO.Editors.openProcurement = function (id) {
    const cur = id ? I.find(S().procurements, id) : null;
    const Y = U.currentYear();
    const p = cur || {
      prNo: nextNo(S().procurements, 'prNo', 'PR-' + Y + '-', 3, 1), title: '', sipRef: '', category: C.PROC_CATEGORIES[0],
      mode: C.PROC_MODES[0], supplier: '', amount: '', stage: 'Planned', targetDate: U.addDays(U.todayISO(), 14), remarks: ''
    };
    const body = F.grid([
      F.input({ label: 'PR / reference number', name: 'prNo', value: p.prNo, required: true }),
      F.select({ label: 'Procurement category', name: 'category', options: C.PROC_CATEGORIES, value: optionLabel(C.PROC_CATEGORIES, p.category), required: true }),
      F.input({ label: 'Title / description', name: 'title', value: p.title, required: true, span: 2, placeholder: 'e.g. Repair of Grade 3 classroom roof' }),
      F.input({ label: 'Aligned SIP / APP program', name: 'sipRef', value: p.sipRef, span: 2, placeholder: 'e.g. SIP 2026–2028 · Learning Environment' }),
      F.select({ label: 'Procurement mode', name: 'mode', options: C.PROC_MODES, value: optionLabel(C.PROC_MODES, p.mode), required: true }),
      F.input({ label: 'Supplier / contractor', name: 'supplier', value: p.supplier, placeholder: 'Leave blank while still canvassing' }),
      F.input({ label: 'Amount (₱)', name: 'amount', type: 'number', value: p.amount, min: 0, step: 0.01, placeholder: '0.00' }),
      F.select({ label: 'Stage', name: 'stage', options: C.PROC_STAGES, value: optionLabel(C.PROC_STAGES, p.stage), required: true }),
      F.input({ label: 'Target / completion date', name: 'targetDate', type: 'date', value: p.targetDate }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: p.remarks, rows: 2, span: 2, placeholder: 'Optional — quotations, inspection notes, next steps…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit procurement' : 'Add to procurement pipeline',
      subtitle: 'Keep every purchase aligned with the approved SIP and tracked from planning to completion.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Add procurement',
      onSubmit: function (fd) {
        const prNo = fdVal(fd, 'prNo');
        const title = fdVal(fd, 'title');
        const amount = fdNum(fd, 'amount');
        if (!prNo) return fail('Please enter a PR or reference number.', 'prNo');
        if (!title) return fail('Please enter the procurement title or description.', 'title');
        if (amount < 0) return fail('Amount cannot be negative.', 'amount');
        const duplicate = S().procurements.some(function (x) { return x.prNo.toLowerCase() === prNo.toLowerCase() && (!cur || x.id !== cur.id); });
        if (duplicate) return fail('Another procurement already uses this PR / reference number.', 'prNo');
        const record = {
          id: cur ? cur.id : U.uid('pr'),
          prNo: prNo, title: title, sipRef: fdVal(fd, 'sipRef'),
          category: fdVal(fd, 'category') || C.PROC_CATEGORIES[0], mode: fdVal(fd, 'mode') || C.PROC_MODES[0],
          supplier: fdVal(fd, 'supplier'), amount: amount, stage: fdVal(fd, 'stage') || 'Planned',
          targetDate: fdVal(fd, 'targetDate'), remarks: fdVal(fd, 'remarks')
        };
        upsert('procurements', record);
        AO.app.commit(cur ? 'Procurement updated.' : 'Procurement added to the pipeline.', 'success');
        return false;
      }
    });
  };

  AO.actions['procurement-new'] = function () { AO.Editors.openProcurement(null); };
  AO.actions['procurement-edit'] = function (el) { AO.Editors.openProcurement(el.dataset.id); };
  AO.actions['procurement-delete'] = function (el) {
    const p = I.find(S().procurements, el.dataset.id);
    if (!p) return;
    AO.app.confirm({
      title: 'Delete procurement record?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete procurement',
      message: 'Remove ' + p.prNo + ' — ' + p.title + ' from the pipeline?',
      onConfirm: function () {
        S().procurements = S().procurements.filter(function (x) { return x.id !== p.id; });
        AO.app.commit('Procurement record deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Inventory
     ========================================================= */

  AO.Editors.openInventory = function (id) {
    const cur = id ? I.item(id) : null;
    const kindDefault = cur ? cur.kind : 'Consumable';
    const codePrefix = kindDefault === 'Equipment' ? 'EQP-' : 'SUP-';
    const nextCode = nextNo((S().inventory || []).filter(function (x) { return (x.kind === 'Equipment') === (kindDefault === 'Equipment'); }), 'code', codePrefix, 3, 1);
    const it = cur || {
      code: nextCode, name: '', kind: 'Consumable', category: 'Office Supplies', unit: 'pc', onHand: 0,
      reorderPoint: 5, unitCost: '', location: 'Supply Room', condition: 'Good', propertyNo: '', remarks: ''
    };
    const body = F.grid([
      F.input({ label: 'Item code', name: 'code', value: it.code, required: true }),
      F.select({ label: 'Item type', name: 'kind', options: C.INVENTORY_KINDS, value: optionLabel(C.INVENTORY_KINDS, it.kind), required: true }),
      F.input({ label: 'Item name / description', name: 'name', value: it.name, required: true, span: 2, placeholder: 'e.g. Bond paper, A4 (ream)' }),
      F.select({ label: 'Category', name: 'category', options: C.INVENTORY_CATEGORIES, value: optionLabel(C.INVENTORY_CATEGORIES, it.category), required: true }),
      F.input({ label: 'Unit of measure', name: 'unit', value: it.unit, required: true, placeholder: 'pc, ream, box, unit…' }),
      F.input({ label: 'Quantity on hand', name: 'onHand', type: 'number', value: it.onHand, required: true, min: 0, step: 1, hint: 'Use “Stock in” after saving to add deliveries or replenishments.' }),
      F.input({ label: 'Reorder point', name: 'reorderPoint', type: 'number', value: it.reorderPoint, required: true, min: 0, step: 1, hint: 'You will be alerted when stock falls to or below this level.' }),
      F.input({ label: 'Unit cost (₱)', name: 'unitCost', type: 'number', value: it.unitCost, min: 0, step: 0.01, placeholder: '0.00' }),
      F.input({ label: 'Storage location', name: 'location', value: it.location, placeholder: 'e.g. Supply Room A' }),
      F.select({ label: 'Condition', name: 'condition', options: C.CONDITIONS, value: optionLabel(C.CONDITIONS, it.condition), required: true }),
      F.input({ label: 'Property number(s)', name: 'propertyNo', value: it.propertyNo, placeholder: 'For equipment — e.g. PROP-2024-001' }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: it.remarks, rows: 2, span: 2, placeholder: 'Optional — supplier, shelf, notes…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit inventory item' : 'Add inventory item',
      subtitle: 'Track supplies and equipment with stock levels, reorder points, and unit costs.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Add item',
      onSubmit: function (fd) {
        const code = fdVal(fd, 'code');
        const name = fdVal(fd, 'name');
        const onHand = fdInt(fd, 'onHand');
        const reorder = fdInt(fd, 'reorderPoint');
        const unitCost = fdNum(fd, 'unitCost');
        if (!code) return fail('Please enter an item code.', 'code');
        if (!name) return fail('Please enter the item name or description.', 'name');
        const duplicate = S().inventory.some(function (x) { return String(x.code || '').toLowerCase() === code.toLowerCase() && (!cur || x.id !== cur.id); });
        if (duplicate) return fail('Another inventory item already uses this item code.', 'code');
        if (onHand < 0) return fail('Quantity on hand cannot be negative.', 'onHand');
        if (reorder < 0) return fail('Reorder point cannot be negative.', 'reorderPoint');
        if (unitCost < 0) return fail('Unit cost cannot be negative.', 'unitCost');
        const record = Object.assign({}, cur || {}, {
          id: cur ? cur.id : U.uid('inv'),
          code: code, name: name, kind: fdVal(fd, 'kind') || 'Consumable', category: fdVal(fd, 'category') || C.INVENTORY_CATEGORIES[0],
          unit: fdVal(fd, 'unit') || 'pc', onHand: onHand, reorderPoint: reorder, unitCost: unitCost,
          location: fdVal(fd, 'location'), condition: fdVal(fd, 'condition') || 'Good',
          propertyNo: fdVal(fd, 'propertyNo'), remarks: fdVal(fd, 'remarks')
        });
        upsert('inventory', record);
        AO.app.commit(cur ? 'Inventory item updated.' : 'Inventory item added.', 'success');
        return false;
      }
    });
  };

  AO.actions['inventory-new'] = function () { AO.Editors.openInventory(null); };
  AO.actions['inventory-edit'] = function (el) { AO.Editors.openInventory(el.dataset.id); };
  AO.actions['inventory-delete'] = function (el) {
    const it = I.item(el.dataset.id);
    if (!it) return;
    const used = (S().issuances || []).filter(function (x) { return x.itemId === it.id; }).length;
    if (used) {
      AO.app.toast('This item has ' + used + ' issuance ' + U.plural(used, 'record') + '. Remove those records first so the stock history stays consistent.', 'error');
      return;
    }
    AO.app.confirm({
      title: 'Delete inventory item?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete item',
      message: 'Remove “' + it.name + '” (' + it.code + ') from the inventory list?',
      onConfirm: function () {
        S().inventory = S().inventory.filter(function (x) { return x.id !== it.id; });
        AO.app.commit('Inventory item deleted.', 'info');
      }
    });
  };

  AO.Editors.openStockIn = function (id) {
    const it = I.item(id);
    if (!it) return;
    const body =
      '<div class="stockin-head">' +
        '<div><div class="stockin-name">' + esc(it.name) + '</div><div class="cell-sub">' + esc(it.code) + ' · ' + esc(it.category || '') + '</div></div>' +
        '<div class="stockin-current"><span class="muted">On hand now</span><strong>' + U.num(it.onHand) + ' ' + esc(it.unit || '') + '</strong></div>' +
      '</div>' +
      F.grid([
        F.input({ label: 'Quantity received', name: 'quantity', type: 'number', min: 1, step: 1, required: true, autofocus: true, placeholder: 'e.g. 20' }),
        F.input({ label: 'Date received', name: 'date', type: 'date', value: U.todayISO(), required: true }),
        F.textarea({ label: 'Remarks', name: 'remarks', rows: 2, span: 2, placeholder: 'Optional — e.g. delivered under PR-2026-003, supplier delivery receipt no.' })
      ]);
    AO.app.modal({
      title: 'Stock in', subtitle: 'Add newly received or replenished stock to this item.', size: 'md', body: body, submitLabel: 'Add to stock',
      onSubmit: function (fd) {
        const qty = fdInt(fd, 'quantity');
        const date = fdVal(fd, 'date') || U.todayISO();
        if (!(qty > 0)) return fail('Enter a quantity greater than zero.', 'quantity');
        const prev = U.num(it.onHand);
        it.onHand = prev + qty;
        it.lastStockIn = { date: date, quantity: qty, remarks: fdVal(fd, 'remarks'), previous: prev };
        AO.app.commit('Stock in recorded — ' + it.name + ' now at ' + it.onHand + ' ' + (it.unit || 'units') + '.', 'success');
        return false;
      }
    });
  };

  AO.actions['inventory-stock-in'] = function (el) { AO.Editors.openStockIn(el.dataset.id); };

  /* =========================================================
     Issuances
     ========================================================= */

  AO.Editors.openIssuance = function (id, presetItemId) {
    const cur = id ? I.find(S().issuances, id) : null;
    const Y = U.currentYear();
    const doc = cur ? cur.docType : ((presetItemId && I.item(presetItemId) && I.item(presetItemId).kind === 'Equipment') ? 'PAR' : 'ICS');
    const prefix = doc === 'PAR' ? 'PAR-' + Y + '-' : doc === 'RIS' ? 'RIS-' + Y + '-' : 'ICS-' + Y + '-';
    const nextRef = nextNo(S().issuances, 'refNo', prefix, 3, 1);
    const it = cur || {
      date: U.todayISO(), itemId: presetItemId || '', quantity: '', issuedTo: '', designation: '',
      refNo: nextRef, docType: doc, purpose: '', remarks: ''
    };
    const body = F.grid([
      F.select({ label: 'Item to issue', name: 'itemId', options: inventoryOptions(cur), value: it.itemId, required: true, placeholder: 'Select item…', span: 2 }),
      F.input({ label: 'Quantity', name: 'quantity', type: 'number', min: 1, step: 1, value: it.quantity, required: true, hint: 'Stock on hand is reduced automatically when you save.' }),
      F.select({ label: 'Document type', name: 'docType', options: C.ISSUANCE_DOCS, value: optionLabel(C.ISSUANCE_DOCS, it.docType), required: true, hint: 'ICS – consumables · PAR – equipment · RIS – requested supplies' }),
      F.input({ label: 'Date issued', name: 'date', type: 'date', value: it.date, required: true }),
      F.input({ label: 'Reference number', name: 'refNo', value: it.refNo, placeholder: 'e.g. ICS-2026-013' }),
      F.input({ label: 'Issued to', name: 'issuedTo', value: it.issuedTo, required: true, placeholder: 'Name of recipient' }),
      F.input({ label: 'Designation / office', name: 'designation', value: it.designation, placeholder: 'e.g. Grade 6 Adviser' }),
      F.input({ label: 'Purpose', name: 'purpose', value: it.purpose, placeholder: 'e.g. Classroom printing and modules' }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: it.remarks, rows: 2, span: 2, placeholder: 'Optional' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit issuance' : 'Issue supplies / equipment',
      subtitle: cur ? 'Saving will adjust stock based on the updated item and quantity.' : 'Recording an issuance deducts the quantity from inventory on hand.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Record issuance',
      onMount: function (form) {
        const qtyEl = form.elements['quantity'];
        if (qtyEl) qtyEl.setAttribute('data-autofocus', '');
      },
      onSubmit: function (fd) {
        const itemId = fdVal(fd, 'itemId');
        const qty = fdInt(fd, 'quantity');
        const issuedTo = fdVal(fd, 'issuedTo');
        const date = fdVal(fd, 'date');
        const item = itemId ? I.item(itemId) : null;
        if (!item) return fail('Please select the item being issued.', 'itemId');
        if (!(qty > 0)) return fail('Enter a quantity greater than zero.', 'quantity');
        if (!issuedTo) return fail('Please enter who the item is issued to.', 'issuedTo');
        if (!date) return fail('Please enter the date issued.', 'date');
        const available = U.num(item.onHand) + (cur && cur.itemId === item.id ? U.num(cur.quantity) : 0);
        if (qty > available) return fail('Only ' + available + ' ' + (item.unit || 'unit') + ' available to issue for ' + item.name + '.', 'quantity');
        const oldItem = cur ? I.item(cur.itemId) : null;
        if (oldItem) oldItem.onHand = U.num(oldItem.onHand) + U.num(cur.quantity);
        item.onHand = U.num(item.onHand) - qty;
        const record = {
          id: cur ? cur.id : U.uid('iss'),
          date: date, itemId: item.id, quantity: qty, issuedTo: issuedTo, designation: fdVal(fd, 'designation'),
          refNo: fdVal(fd, 'refNo'), docType: fdVal(fd, 'docType') || 'ICS', purpose: fdVal(fd, 'purpose'), remarks: fdVal(fd, 'remarks')
        };
        upsert('issuances', record);
        AO.app.commit(cur ? 'Issuance updated — stock adjusted.' : 'Issuance recorded — stock updated.', 'success');
        return false;
      }
    });
  };

  AO.actions['issuance-new'] = function (el) { AO.Editors.openIssuance(null, el.dataset.item || null); };
  AO.actions['issuance-edit'] = function (el) { AO.Editors.openIssuance(el.dataset.id); };
  AO.actions['issuance-delete'] = function (el) {
    const rec = I.find(S().issuances, el.dataset.id);
    if (!rec) return;
    const item = I.item(rec.itemId);
    AO.app.confirm({
      title: 'Delete issuance record?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete & restore stock',
      message: 'Remove the issuance of ' + rec.quantity + ' ' + (item ? (item.unit || 'unit') + ' of ' + item.name : 'item(s)') + ' to ' + rec.issuedTo + '? The quantity will be returned to stock on hand.',
      onConfirm: function () {
        if (item) item.onHand = U.num(item.onHand) + U.num(rec.quantity);
        S().issuances = S().issuances.filter(function (x) { return x.id !== rec.id; });
        AO.app.commit('Issuance deleted — stock restored.', 'info');
      }
    });
  };

  /* =========================================================
     Budgets
     ========================================================= */

  AO.Editors.openBudget = function (id, preset) {
    const cur = id ? I.find(S().budgets, id) : null;
    const year = cur ? cur.year : (preset && preset.year ? Number(preset.year) : (I.financeYear() || U.currentYear()));
    const b = cur || { year: year, category: (preset && preset.category) || C.MOOE_CATEGORIES[0], allotment: '' };
    const body = F.grid([
      F.input({ label: 'Fiscal year', name: 'year', type: 'number', value: b.year, min: 2000, max: 2100, step: 1, required: true }),
      F.select({ label: 'MOOE category', name: 'category', options: C.MOOE_CATEGORIES, value: optionLabel(C.MOOE_CATEGORIES, b.category), required: true }),
      F.input({ label: 'Allotment (₱)', name: 'allotment', type: 'number', value: b.allotment, min: 0, step: 0.01, required: true, span: 2, placeholder: '0.00', hint: 'Enter the approved allotment for this category. Utilized amounts come from recorded disbursements.' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit budget allotment' : 'Add budget allotment',
      subtitle: 'Set the MOOE allocation per category. Disbursements are counted against these amounts automatically.',
      size: 'md', body: body, submitLabel: cur ? 'Save changes' : 'Add allotment',
      onSubmit: function (fd) {
        const y = fdInt(fd, 'year');
        const category = fdVal(fd, 'category');
        const allotment = fdNum(fd, 'allotment');
        if (y < 2000 || y > 2100) return fail('Enter a valid fiscal year (2000–2100).', 'year');
        if (!category) return fail('Please select an MOOE category.', 'category');
        if (!(allotment > 0)) return fail('Allotment must be greater than zero.', 'allotment');
        const duplicate = S().budgets.some(function (x) { return Number(x.year) === y && x.category === category && (!cur || x.id !== cur.id); });
        if (duplicate) return fail('An allotment for this category and year already exists. Edit that entry instead.', 'category');
        const record = { id: cur ? cur.id : U.uid('bud'), year: y, category: category, allotment: allotment };
        upsert('budgets', record);
        AO.ui.filters.financeYear = String(y);
        AO.app.commit(cur ? 'Budget allotment updated.' : 'Budget allotment added.', 'success');
        return false;
      }
    });
  };

  AO.actions['budget-new'] = function () { AO.Editors.openBudget(null); };
  AO.actions['budget-edit'] = function (el) { AO.Editors.openBudget(el.dataset.id); };
  AO.actions['budget-delete'] = function (el) {
    const b = I.find(S().budgets, el.dataset.id);
    if (!b) return;
    AO.app.confirm({
      title: 'Delete budget allotment?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete allotment',
      message: 'Remove the ' + b.year + ' allotment for “' + b.category + '” (' + U.peso(b.allotment) + ')? Recorded disbursements are not deleted, but the category will show as over budget.',
      onConfirm: function () {
        S().budgets = S().budgets.filter(function (x) { return x.id !== b.id; });
        AO.app.commit('Budget allotment deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Disbursements
     ========================================================= */

  function syncDisbForm(form, changed) {
    const stageEl = form.elements['stage'];
    const dateEl = form.elements['date'];
    const disbEl = form.elements['disbursedDate'];
    const dueEl = form.elements['liquidationDue'];
    const liqEl = form.elements['liquidatedDate'];
    const subEl = form.elements['submittedDate'];
    if (!stageEl || !dateEl || !disbEl || !dueEl || !liqEl || !subEl) return;
    const stage = stageEl.value;
    const days = U.int(S().meta.liquidationDays, 30) || 30;
    const forward = ['Disbursed', 'Liquidated', 'Submitted'].indexOf(stage) !== -1;
    const today = U.todayISO();

    if (changed === 'stage' && forward) {
      if (!disbEl.value) disbEl.value = dateEl.value || today;
      if (!dueEl.value && disbEl.value) dueEl.value = U.addDays(disbEl.value, days);
      if ((stage === 'Liquidated' || stage === 'Submitted') && !liqEl.value) liqEl.value = today;
      if (stage === 'Submitted' && !subEl.value) subEl.value = today;
    }
    if (changed === 'disbursedDate' && disbEl.value && forward) {
      dueEl.value = U.addDays(disbEl.value, days);
    }
    if (changed === 'mount' && forward && disbEl.value && !dueEl.value) {
      dueEl.value = U.addDays(disbEl.value, days);
    }
  }

  AO.Editors.openDisbursement = function (id) {
    const cur = id ? I.find(S().disbursements, id) : null;
    const Y = U.currentYear();
    const d = cur || {
      refNo: nextNo(S().disbursements, 'refNo', 'DV-' + Y + '-', 3, 1), date: U.todayISO(), payee: '', particular: '',
      category: C.MOOE_CATEGORIES[0], amount: '', fundSource: 'MOOE', stage: 'Obligated', disbursedDate: '',
      liquidationDue: '', liquidatedDate: '', submittedDate: '', remarks: ''
    };
    const body = F.grid([
      F.input({ label: 'DV / reference number', name: 'refNo', value: d.refNo, required: true }),
      F.input({ label: 'DV date', name: 'date', type: 'date', value: d.date, required: true }),
      F.input({ label: 'Payee', name: 'payee', value: d.payee, required: true, placeholder: 'Name of payee / supplier' }),
      F.select({ label: 'MOOE category', name: 'category', options: C.MOOE_CATEGORIES, value: optionLabel(C.MOOE_CATEGORIES, d.category), required: true }),
      F.input({ label: 'Particulars', name: 'particular', value: d.particular, required: true, span: 2, placeholder: 'e.g. Electricity — October 2026' }),
      F.input({ label: 'Amount (₱)', name: 'amount', type: 'number', value: d.amount, min: 0, step: 0.01, required: true, placeholder: '0.00' }),
      F.select({ label: 'Fund source', name: 'fundSource', options: C.FUND_SOURCES, value: optionLabel(C.FUND_SOURCES, d.fundSource) }),
      F.select({ label: 'Stage', name: 'stage', options: C.DISB_STAGES, value: optionLabel(C.DISB_STAGES, d.stage), required: true, hint: 'Choosing a stage fills in blank dates automatically using your workspace liquidation period (' + U.int(S().meta.liquidationDays, 30) + ' days).' }),
      F.input({ label: 'Date disbursed', name: 'disbursedDate', type: 'date', value: d.disbursedDate }),
      F.input({ label: 'Liquidation due', name: 'liquidationDue', type: 'date', value: d.liquidationDue, hint: 'Leave blank to compute from the disbursement date.' }),
      F.input({ label: 'Date liquidated', name: 'liquidatedDate', type: 'date', value: d.liquidatedDate }),
      F.input({ label: 'Date submitted to SDO', name: 'submittedDate', type: 'date', value: d.submittedDate }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: d.remarks, rows: 2, span: 2, placeholder: 'Optional — e.g. awaiting official receipt, partial payment…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit disbursement' : 'Record disbursement',
      subtitle: 'Track each cash disbursement from obligation to liquidation and SDO submission.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Record disbursement',
      onMount: function (form) { syncDisbForm(form, 'mount'); },
      onInput: function (form, e) {
        if (['stage', 'disbursedDate'].indexOf(e.target.name) !== -1) syncDisbForm(form, e.target.name);
      },
      onSubmit: function (fd) {
        const refNo = fdVal(fd, 'refNo');
        const date = fdVal(fd, 'date');
        const payee = fdVal(fd, 'payee');
        const particular = fdVal(fd, 'particular');
        const amount = fdNum(fd, 'amount');
        const stage = fdVal(fd, 'stage') || 'Obligated';
        const days = U.int(S().meta.liquidationDays, 30) || 30;
        if (!refNo) return fail('Please enter the DV or reference number.', 'refNo');
        if (!date) return fail('Please enter the DV date.', 'date');
        if (!payee) return fail('Please enter the payee.', 'payee');
        if (!particular) return fail('Please enter the particulars.', 'particular');
        if (!(amount > 0)) return fail('Amount must be greater than zero.', 'amount');
        const duplicate = S().disbursements.some(function (x) { return String(x.refNo || '').toLowerCase() === refNo.toLowerCase() && (!cur || x.id !== cur.id); });
        if (duplicate) return fail('Another disbursement already uses this DV / reference number.', 'refNo');

        const rec = {
          id: cur ? cur.id : U.uid('dis'), date: date, refNo: refNo, payee: payee, particular: particular,
          category: fdVal(fd, 'category') || C.MOOE_CATEGORIES[0], amount: amount, fundSource: fdVal(fd, 'fundSource') || 'MOOE',
          stage: stage, disbursedDate: fdVal(fd, 'disbursedDate'), liquidationDue: fdVal(fd, 'liquidationDue'),
          liquidatedDate: fdVal(fd, 'liquidatedDate'), submittedDate: fdVal(fd, 'submittedDate'), remarks: fdVal(fd, 'remarks')
        };

        if (stage === 'Obligated') {
          rec.disbursedDate = ''; rec.liquidationDue = ''; rec.liquidatedDate = ''; rec.submittedDate = '';
        } else if (stage !== 'Cancelled') {
          if (!rec.disbursedDate) return fail('Date disbursed is required for this stage.', 'disbursedDate');
          if (rec.disbursedDate < rec.date) return fail('The disbursement date cannot be earlier than the DV date.', 'disbursedDate');
          if (!rec.liquidationDue) rec.liquidationDue = U.addDays(rec.disbursedDate, days);
          if (rec.liquidationDue < rec.disbursedDate) return fail('Liquidation due date cannot be earlier than the disbursement date.', 'liquidationDue');
          if (stage === 'Disbursed') { rec.liquidatedDate = ''; rec.submittedDate = ''; }
          if (stage === 'Liquidated' || stage === 'Submitted') {
            if (!rec.liquidatedDate) return fail('Date liquidated is required for this stage.', 'liquidatedDate');
            if (rec.liquidatedDate < rec.disbursedDate) return fail('The liquidation date cannot be earlier than the disbursement date.', 'liquidatedDate');
          }
          if (stage === 'Liquidated') rec.submittedDate = '';
          if (stage === 'Submitted') {
            if (!rec.submittedDate) return fail('Date submitted to SDO is required for this stage.', 'submittedDate');
            if (rec.submittedDate < rec.liquidatedDate) return fail('The submission date cannot be earlier than the liquidation date.', 'submittedDate');
          }
        }
        upsert('disbursements', rec);
        AO.app.commit(cur ? 'Disbursement updated.' : 'Disbursement recorded.', 'success');
        return false;
      }
    });
  };

  AO.actions['disbursement-new'] = function () { AO.Editors.openDisbursement(null); };
  AO.actions['disbursement-edit'] = function (el) { AO.Editors.openDisbursement(el.dataset.id); };
  AO.actions['disbursement-delete'] = function (el) {
    const d = I.find(S().disbursements, el.dataset.id);
    if (!d) return;
    AO.app.confirm({
      title: 'Delete disbursement record?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete disbursement',
      message: 'Remove ' + d.refNo + ' (' + U.peso(d.amount) + ' to ' + d.payee + ')? This will also change your MOOE utilization figures.',
      onConfirm: function () {
        S().disbursements = S().disbursements.filter(function (x) { return x.id !== d.id; });
        AO.app.commit('Disbursement record deleted.', 'info');
      }
    });
  };

  /* =========================================================
     SDO submissions
     ========================================================= */

  AO.Editors.openSubmission = function (id) {
    const cur = id ? I.find(S().submissions, id) : null;
    const s = cur || {
      title: '', period: U.monthLabel(U.currentMonth()), dueDate: U.addDays(U.todayISO(), 7),
      submittedDate: '', receivedBy: '', remarks: ''
    };
    const datalist = '<datalist id="sdo-doc-list">' + C.SDO_DOCS.map(function (d) { return '<option value="' + esc(d) + '"></option>'; }).join('') + '</datalist>';
    const body = F.grid([
      F.input({ label: 'Report / document title', name: 'title', value: s.title, required: true, span: 2, list: 'sdo-doc-list', placeholder: 'Choose a suggestion or type your own', hint: 'Start typing or pick from the common SDO reports list.' }),
      F.input({ label: 'Period covered', name: 'period', value: s.period, placeholder: 'e.g. November 2026, Q4 2026' }),
      F.input({ label: 'Due date', name: 'dueDate', type: 'date', value: s.dueDate, required: true }),
      F.input({ label: 'Date submitted', name: 'submittedDate', type: 'date', value: s.submittedDate, hint: 'Leave blank while still pending.' }),
      F.input({ label: 'Received by / receiving unit', name: 'receivedBy', value: s.receivedBy, placeholder: 'e.g. SDO Accounting Unit' }),
      F.textarea({ label: 'Remarks', name: 'remarks', value: s.remarks, rows: 2, span: 2, placeholder: 'Optional — notes, lacking attachments, follow-ups…' })
    ]) + datalist;
    AO.app.modal({
      title: cur ? 'Edit SDO submission' : 'Add SDO submission',
      subtitle: 'Log the reports you file with the Schools Division Office and monitor their deadlines.',
      size: 'lg', body: body, submitLabel: cur ? 'Save changes' : 'Add submission',
      onSubmit: function (fd) {
        const title = fdVal(fd, 'title');
        const dueDate = fdVal(fd, 'dueDate');
        if (!title) return fail('Please enter the report or document title.', 'title');
        if (!dueDate) return fail('Please enter the due date.', 'dueDate');
        const record = {
          id: cur ? cur.id : U.uid('sub'), title: title, period: fdVal(fd, 'period'), dueDate: dueDate,
          submittedDate: fdVal(fd, 'submittedDate'), receivedBy: fdVal(fd, 'receivedBy'), remarks: fdVal(fd, 'remarks')
        };
        upsert('submissions', record);
        AO.app.commit(cur ? 'SDO submission updated.' : 'SDO submission added.', 'success');
        return false;
      }
    });
  };

  AO.actions['submission-new'] = function () { AO.Editors.openSubmission(null); };
  AO.actions['submission-edit'] = function (el) { AO.Editors.openSubmission(el.dataset.id); };
  AO.actions['submission-delete'] = function (el) {
    const s = I.find(S().submissions, el.dataset.id);
    if (!s) return;
    AO.app.confirm({
      title: 'Delete SDO submission?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete submission',
      message: 'Remove “' + s.title + '”' + (s.period ? ' (' + s.period + ')' : '') + ' from the submission tracker?',
      onConfirm: function () {
        S().submissions = S().submissions.filter(function (x) { return x.id !== s.id; });
        AO.app.commit('SDO submission deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Tasks
     ========================================================= */

  AO.Editors.openTask = function (id) {
    const cur = id ? I.find(S().tasks, id) : null;
    const t = cur || { title: '', module: 'General', priority: 'Medium', dueDate: U.addDays(U.todayISO(), 1), status: 'Open', notes: '' };
    const body = F.grid([
      F.input({ label: 'Task', name: 'title', value: t.title, required: true, span: 2, placeholder: 'What needs to be done?' }),
      F.select({ label: 'Module', name: 'module', options: C.TASK_MODULES, value: optionLabel(C.TASK_MODULES, t.module), required: true }),
      F.select({ label: 'Priority', name: 'priority', options: C.PRIORITIES, value: optionLabel(C.PRIORITIES, t.priority), required: true }),
      F.input({ label: 'Due date', name: 'dueDate', type: 'date', value: t.dueDate }),
      F.select({ label: 'Status', name: 'status', options: C.TASK_STATUSES, value: optionLabel(C.TASK_STATUSES, t.status), required: true }),
      F.textarea({ label: 'Notes', name: 'notes', value: t.notes, rows: 2, span: 2, placeholder: 'Optional details, reminders, or links to documents…' })
    ]);
    AO.app.modal({
      title: cur ? 'Edit task' : 'Add task',
      subtitle: 'Capture deadlines and to-dos across personnel, property, and finance.',
      size: 'md', body: body, submitLabel: cur ? 'Save changes' : 'Add task',
      onSubmit: function (fd) {
        const title = fdVal(fd, 'title');
        if (!title) return fail('Please enter the task title.', 'title');
        const record = {
          id: cur ? cur.id : U.uid('task'), title: title, module: fdVal(fd, 'module') || 'General',
          priority: fdVal(fd, 'priority') || 'Medium', dueDate: fdVal(fd, 'dueDate'),
          status: fdVal(fd, 'status') || 'Open', notes: fdVal(fd, 'notes')
        };
        upsert('tasks', record);
        AO.app.commit(cur ? 'Task updated.' : 'Task added.', 'success');
        return false;
      }
    });
  };

  AO.actions['task-new'] = function () { AO.Editors.openTask(null); };
  AO.actions['task-edit'] = function (el) { AO.Editors.openTask(el.dataset.id); };
  AO.actions['task-delete'] = function (el) {
    const t = I.find(S().tasks, el.dataset.id);
    if (!t) return;
    AO.app.confirm({
      title: 'Delete task?', icon: 'trash', tone: 'danger', confirmLabel: 'Delete task',
      message: 'Remove the task “' + t.title + '” from your list?',
      onConfirm: function () {
        S().tasks = S().tasks.filter(function (x) { return x.id !== t.id; });
        AO.app.commit('Task deleted.', 'info');
      }
    });
  };

  /* =========================================================
     Workspace settings
     ========================================================= */

  AO.Editors.openWorkspace = function (opts) {
    const o = opts || {};
    const m = S().meta;
    const body = F.grid([
      F.input({ label: 'School / office name', name: 'schoolName', value: m.schoolName, required: true, span: 2, placeholder: 'e.g. San Vicente Elementary School' }),
      F.input({ label: 'School ID', name: 'schoolId', value: m.schoolId, placeholder: 'e.g. 123456' }),
      F.input({ label: 'School year', name: 'schoolYear', value: m.schoolYear, placeholder: 'e.g. 2026–2027' }),
      F.input({ label: 'Schools Division Office', name: 'division', value: m.division, span: 2, placeholder: 'e.g. Schools Division Office of San Vicente' }),
      F.input({ label: 'District', name: 'district', value: m.district, placeholder: 'e.g. District I' }),
      F.input({ label: 'Liquidation period (days)', name: 'liquidationDays', type: 'number', value: m.liquidationDays, min: 1, max: 120, step: 1, required: true, hint: 'Default number of days to liquidate a cash advance or disbursement. Usually 30 days.' }),
      F.input({ label: 'Administrative Officer', name: 'aoName', value: m.aoName, placeholder: 'Full name' }),
      F.input({ label: 'AO position / title', name: 'aoTitle', value: m.aoTitle, placeholder: 'e.g. Administrative Officer II' })
    ]);
    AO.app.modal({
      title: o.isOnboarding ? 'Set up your workspace' : 'Workspace settings',
      subtitle: o.isOnboarding ? 'Just the essentials — you can change these anytime in Settings.' : 'These details appear in the sidebar and in your printable situation report.',
      size: 'lg', body: body, submitLabel: o.isOnboarding ? 'Create my workspace' : 'Save workspace', cancelLabel: o.isOnboarding ? 'Back' : 'Cancel',
      onCancel: o.isOnboarding ? function () { AO.app.openOnboarding(); } : null,
      onSubmit: function (fd) {
        const schoolName = fdVal(fd, 'schoolName');
        const liqDays = fdInt(fd, 'liquidationDays');
        if (!schoolName) return fail('Please enter the school or office name.', 'schoolName');
        if (liqDays < 1 || liqDays > 120) return fail('Liquidation period should be between 1 and 120 days.', 'liquidationDays');
        const meta = S().meta;
        meta.schoolName = schoolName;
        meta.schoolId = fdVal(fd, 'schoolId');
        meta.schoolYear = fdVal(fd, 'schoolYear');
        meta.division = fdVal(fd, 'division');
        meta.district = fdVal(fd, 'district');
        meta.aoName = fdVal(fd, 'aoName');
        meta.aoTitle = fdVal(fd, 'aoTitle') || 'Administrative Officer';
        meta.liquidationDays = liqDays;
        meta.onboarded = true;
        if (o.isOnboarding) meta.isSample = false;
        AO.app.commit(o.isOnboarding ? 'Workspace ready. Welcome to AO Desk!' : 'Workspace settings saved.', 'success');
        return false;
      }
    });
  };

  AO.actions['workspace-edit'] = function () { AO.Editors.openWorkspace({}); };
})();
