/* AO Desk — tasks & deadlines view */
(function () {
  const AO = window.AO;
  const U = AO.Utils;
  const C = AO.Constants;
  const I = AO.Insights;
  const UI = AO.UI;

  function S() { return AO.Store.state; }
  function esc(v) { return U.esc(v); }
  function filters() { return AO.ui.filters; }

  const PRI_RANK = { High: 0, Medium: 1, Low: 2 };
  const TODAY = function () { return U.todayISO(); };

  function moduleMeta(mod) {
    if (mod === 'Personnel') return { cls: 'blue', icon: 'users' };
    if (mod === 'Property & Supply') return { cls: 'green', icon: 'package' };
    if (mod === 'Finance') return { cls: 'gold', icon: 'coins' };
    return { cls: 'slate', icon: 'clipboard' };
  }

  AO.actions['task-toggle'] = function (el) {
    const t = I.find(S().tasks, el.dataset.id);
    if (!t) return;
    t.status = t.status === 'Done' ? 'Open' : 'Done';
    AO.app.commit(t.status === 'Done' ? 'Task marked as done.' : 'Task reopened.', t.status === 'Done' ? 'success' : 'info');
  };

  function render() {
    const f = filters();
    if (!f.taskStatus) f.taskStatus = 'Open';
    const search = f.taskSearch || '';
    const statusFilter = f.taskStatus || 'Open';
    const moduleFilter = f.taskModule || 'All';
    const priorityFilter = f.taskPriority || 'All';
    const all = S().tasks || [];
    const summary = I.taskSummary();
    const today = TODAY();

    let rows = all.slice().sort(function (a, b) {
      const ac = a.status === 'Done' ? 1 : 0, bc = b.status === 'Done' ? 1 : 0;
      if (ac !== bc) return ac - bc;
      if (!ac) {
        const ad = a.dueDate || '9999-12-31', bd = b.dueDate || '9999-12-31';
        if (ad !== bd) return ad < bd ? -1 : 1;
        const ap = PRI_RANK[a.priority] !== undefined ? PRI_RANK[a.priority] : 3;
        const bp = PRI_RANK[b.priority] !== undefined ? PRI_RANK[b.priority] : 3;
        if (ap !== bp) return ap - bp;
        return U.byName(a.title, b.title);
      }
      const ad = a.dueDate || '0000-00-00', bd = b.dueDate || '0000-00-00';
      if (ad !== bd) return ad > bd ? -1 : 1;
      return U.byName(a.title, b.title);
    });

    rows = rows.filter(function (t) {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (moduleFilter !== 'All' && t.module !== moduleFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (search && !U.matches([t.title, t.notes, t.module, t.priority, t.status].join(' '), search)) return false;
      return true;
    });

    const active = Boolean(search || statusFilter !== 'Open' || moduleFilter !== 'All' || priorityFilter !== 'All');

    let body;
    if (!all.length) {
      body = '<section class="card">' + UI.empty({
        icon: 'checklist', title: 'No tasks yet',
        text: 'Capture deadlines, reports, and follow-ups here so they do not live only in your head or on sticky notes.',
        action: '<button class="btn btn-primary" data-action="task-new">' + AO.icon('plus', 16) + ' Add first task</button>'
      }) + '</section>';
    } else if (!rows.length) {
      const clearLabel = statusFilter === 'Open' && !search && moduleFilter === 'All' && priorityFilter === 'All' ? 'All tasks are done — nice work.' : 'No tasks match these filters';
      body = '<section class="card">' + UI.empty({
        icon: statusFilter === 'Open' && !search && moduleFilter === 'All' && priorityFilter === 'All' ? 'checkCircle' : 'search',
        title: clearLabel,
        text: statusFilter === 'Open' && !search && moduleFilter === 'All' && priorityFilter === 'All' ? 'Switch the status filter to “All” or “Done” to review completed tasks, or add a new one.' : 'Try a different status, module, priority, or search term.',
        action: '<button class="btn btn-outline btn-sm" data-action="task-clear">' + (statusFilter === 'Open' && !search && moduleFilter === 'All' && priorityFilter === 'All' ? 'Show all tasks' : 'Clear filters') + '</button>'
      }) + '</section>';
    } else {
      body = '<section class="card task-card"><div class="task-list">' + rows.map(function (t) {
        const done = t.status === 'Done';
        const overdue = !done && t.dueDate && t.dueDate < today;
        const dueSoon = !done && t.dueDate && t.dueDate >= today && t.dueDate <= U.addDays(today, 7);
        const mm = moduleMeta(t.module);
        const notes = t.notes ? '<p class="task-notes">' + esc(U.truncate(t.notes, 150)) + '</p>' : '';
        return '<div class="task-item' + (done ? ' is-done' : '') + (overdue ? ' is-overdue' : '') + '">' +
          '<button class="task-check' + (done ? ' is-checked' : '') + '" data-action="task-toggle" data-id="' + esc(t.id) + '" aria-label="' + (done ? 'Reopen task' : 'Mark task as done') + '" aria-pressed="' + done + '" title="' + (done ? 'Reopen task' : 'Mark as done') + '">' + AO.icon(done ? 'checkCircle' : 'circle', 23) + '</button>' +
          '<div class="task-body">' +
            '<div class="task-title-row"><button class="task-title-btn" data-action="task-edit" data-id="' + esc(t.id) + '">' + esc(t.title) + '</button>' +
              (overdue ? UI.badge('Overdue', 'red') : dueSoon ? UI.badge('Due soon', 'amber') : '') +
            '</div>' + notes +
            '<div class="task-meta">' +
              '<span class="module-chip module-chip--' + mm.cls + '">' + AO.icon(mm.icon, 13) + esc(t.module || 'General') + '</span>' +
              UI.priority(t.priority || 'Low') +
              '<span class="task-due">' + AO.icon('calendar', 14) + (done ? '<span class="muted">Completed · due ' + esc(t.dueDate ? U.fmtDate(t.dueDate) : '—') + '</span>' : UI.dueLabel(t.dueDate)) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="task-actions">' +
            UI.rowBtn('task-edit', t.id, 'edit', 'Edit task') +
            UI.rowBtn('task-delete', t.id, 'trash', 'Delete task', 'btn-icon--danger') +
          '</div>' +
        '</div>';
      }).join('') + '</div></section>';
    }

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Workspace', title: 'Tasks & Deadlines',
        subtitle: 'One list for every report, follow-up, and reminder across personnel, property, and finance.',
        actions: '<button class="btn btn-primary" data-action="task-new">' + AO.icon('plus', 16) + ' Add task</button>'
      }) +
      UI.summaryStrip([
        { label: 'Open tasks', value: String(summary.open), tone: 'blue', sub: 'Still to be done' },
        { label: 'Overdue', value: String(summary.overdue), tone: summary.overdue ? 'red' : 'green', sub: summary.overdue ? 'Past the due date' : 'Nothing overdue' },
        { label: 'Due within 7 days', value: String(summary.dueSoon), tone: summary.dueSoon ? 'amber' : 'green', sub: 'Including today' },
        { label: 'Completed', value: String(summary.done), tone: 'green', sub: 'Archived in your history' }
      ]) +
      '<section class="card filter-card">' +
        '<div class="toolbar">' +
          UI.filterSearch('task-search', 'taskSearch', 'Search tasks or notes…', search) +
          UI.filterSelect('task-status', 'taskStatus', ['Open', 'Done', 'All'].map(function (v) { return { value: v, label: v === 'All' ? 'All statuses' : v + ' tasks' }; }), statusFilter, 'Filter by task status') +
          UI.filterSelect('task-module', 'taskModule', ['All'].concat(C.TASK_MODULES).map(function (v) { return { value: v, label: v === 'All' ? 'All modules' : v }; }), moduleFilter, 'Filter by module') +
          UI.filterSelect('task-priority', 'taskPriority', ['All'].concat(C.PRIORITIES).map(function (v) { return { value: v, label: v === 'All' ? 'All priorities' : v + ' priority' }; }), priorityFilter, 'Filter by priority') +
          '<div class="toolbar-meta">' + (all.length ? 'Showing ' + rows.length + ' of ' + all.length + ' tasks' : '') +
          (active && all.length ? '<button class="link-btn" data-action="task-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' +
      '</section>' +
      body +
    '</div>';
  }

  AO.actions['task-clear'] = function () {
    AO.ui.filters.taskSearch = '';
    AO.ui.filters.taskStatus = 'Open';
    AO.ui.filters.taskModule = 'All';
    AO.ui.filters.taskPriority = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  AO.views = AO.views || {};
  AO.views.tasks = { render: render };
})();
