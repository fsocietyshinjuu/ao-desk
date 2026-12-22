/* AO Desk — property & supply views */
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
    { key: 'procurement', route: '#/property/procurement', label: 'Procurement', icon: 'truck' },
    { key: 'inventory', route: '#/property/inventory', label: 'Inventory', icon: 'package' },
    { key: 'issuances', route: '#/property/issuances', label: 'Issuances', icon: 'arrowUpFromLine' }
  ];

  function tabCounts() {
    const proc = I.procurementSummary();
    const inv = I.inventorySummary();
    const iss = I.issuanceSummary();
    return { procurement: proc.active, inventory: inv.lowCount, issuances: iss.total };
  }

  function tabs(active) {
    const counts = tabCounts();
    return '<nav class="tabs" aria-label="Property and supply sections">' + TAB_DEFS.map(function (t) {
      const n = counts[t.key];
      return '<a class="tab' + (t.key === active ? ' is-active' : '') + '" href="' + t.route + '"' + (t.key === active ? ' aria-current="page"' : '') + '>' +
        AO.icon(t.icon, 17) + '<span>' + t.label + '</span>' + (n ? '<span class="tab-badge">' + n + '</span>' : '') +
      '</a>';
    }).join('') + '</nav>';
  }

  /* =========================================================
     PROCUREMENT
     ========================================================= */

  const ADVANCE_LABELS = {
    'PR Prepared': 'Prepare PR',
    'Canvassing': 'Start canvassing',
    'PO / Contract': 'Issue PO / contract',
    'Delivered': 'Mark delivered',
    'Inspected': 'Mark inspected',
    'Completed': 'Complete'
  };

  AO.actions['procurement-advance'] = function (el) {
    const p = I.find(S().procurements, el.dataset.id);
    if (!p) return;
    const next = I.procurementNext(p.stage);
    if (!next) return;
    p.stage = next;
    AO.app.commit(p.prNo + ' moved to “' + next + '”.', 'success');
  };

  function renderProcurement() {
    const f = filters();
    const summary = I.procurementSummary();
    const search = f.procSearch || '';
    const stageFilter = f.procStage || 'All';
    let rows = (S().procurements || []).slice().sort(function (a, b) {
      const ac = a.stage === 'Completed' ? 1 : 0, bc = b.stage === 'Completed' ? 1 : 0;
      if (ac !== bc) return ac - bc;
      const ad = a.targetDate || '9999-12-31', bd = b.targetDate || '9999-12-31';
      if (ad !== bd) return ad < bd ? -1 : 1;
      return U.byName(a.title, b.title);
    });
    rows = rows.filter(function (p) {
      if (stageFilter !== 'All' && p.stage !== stageFilter) return false;
      if (search && !U.matches([p.prNo, p.title, p.sipRef, p.supplier, p.category, p.mode, p.remarks].join(' '), search)) return false;
      return true;
    });
    const active = Boolean(search || stageFilter !== 'All');
    const total = (S().procurements || []).length;

    const pipeline = '<div class="pipeline" aria-label="Procurement pipeline by stage">' + C.PROC_STAGES.map(function (s, i) {
      const n = summary.pipeline[s] || 0;
      const on = stageFilter === s;
      return '<button class="pipeline-stage' + (n ? ' has-items' : '') + (on ? ' is-active' : '') + '" data-action="proc-filter-stage" data-stage="' + esc(s) + '" title="Show ' + esc(s) + ' procurements">' +
        '<span class="pipeline-num">' + (i + 1) + '</span><span class="pipeline-text"><strong>' + esc(s) + '</strong><small>' + n + ' ' + U.plural(n, 'project') + '</small></span>' +
      '</button>';
    }).join('<span class="pipeline-arrow" aria-hidden="true">' + AO.icon('chevronRight', 14) + '</span>') + '</div>';

    const body = !total
      ? UI.empty({
          icon: 'truck', title: 'No procurements in the pipeline yet',
          text: 'Start with a planned purchase from your approved SIP, then move it through PR, canvassing, PO, delivery, inspection, and completion.',
          action: '<button class="btn btn-primary" data-action="procurement-new">' + AO.icon('plus', 16) + ' Add first procurement</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No procurements match these filters',
            text: 'Try another stage or search term.',
            action: '<button class="btn btn-outline btn-sm" data-action="proc-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>PR / Procurement</th><th>Supplier & mode</th><th class="th-right">Amount</th><th>Stage & target</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (p) {
            const next = I.procurementNext(p.stage);
            const done = p.stage === 'Completed';
            const target = p.targetDate
              ? (done ? '<span class="muted">Completed</span>' : 'Target: ' + UI.dueLabel(p.targetDate))
              : '<span class="muted">No target date</span>';
            return '<tr' + (done ? ' class="tr-muted"' : '') + '>' +
              '<td><div class="cell-stack"><div><button class="cell-link mono" data-action="procurement-edit" data-id="' + esc(p.id) + '">' + esc(p.prNo || 'PR') + '</button> ' + (p.sipRef ? '<span class="sip-tag" title="Aligned SIP / APP program">' + AO.icon('layers', 12) + esc(U.truncate(p.sipRef, 40)) + '</span>' : '') + '</div>' +
                '<strong class="cell-title">' + esc(p.title) + '</strong>' +
                '<span class="cell-sub">' + esc(p.category || 'Uncategorized') + (p.remarks ? ' · ' + esc(U.truncate(p.remarks, 56)) : '') + '</span></div></td>' +
              '<td>' + (p.supplier ? '<span>' + esc(p.supplier) + '</span>' : '<span class="muted">Not yet awarded</span>') + '<div class="cell-sub">' + esc(p.mode || '—') + '</div></td>' +
              '<td class="th-right"><strong>' + (U.num(p.amount) ? U.peso(p.amount) : '<span class="muted">—</span>') + '</strong></td>' +
              '<td>' + UI.status(p.stage) + '<div class="cell-sub">' + target + '</div></td>' +
              '<td><div class="row-actions">' +
                (next ? '<button class="btn btn-soft btn-sm" data-action="procurement-advance" data-id="' + esc(p.id) + '" title="Move to ' + esc(next) + '">' + AO.icon('arrowRight', 15) + ' ' + esc(ADVANCE_LABELS[next] || next) + '</button>' : '') +
                UI.rowBtn('procurement-edit', p.id, 'edit', 'Edit procurement') +
                UI.rowBtn('procurement-delete', p.id, 'trash', 'Delete procurement', 'btn-icon--danger') +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Property & Supply Management', title: 'Procurement Pipeline',
        subtitle: 'Keep every purchase aligned with the approved SIP and tracked from planning to completion.',
        actions: '<button class="btn btn-primary" data-action="procurement-new">' + AO.icon('plus', 16) + ' Add procurement</button>'
      }) +
      tabs('procurement') +
      UI.summaryStrip([
        { label: 'Active procurements', value: String(summary.active), tone: 'blue', sub: summary.active ? 'In progress across stages' : 'Nothing in progress' },
        { label: 'Pipeline value', value: U.pesoCompact(summary.activeValue), sub: 'Active projects only', tone: 'gold' },
        { label: 'Delivered · awaiting inspection', value: String(summary.delivered), tone: summary.delivered ? 'amber' : 'green', sub: summary.delivered ? 'Schedule joint inspection' : 'Nothing waiting' },
        { label: 'Completed', value: String(summary.completed), tone: 'green', sub: 'Inspected and accepted' }
      ]) +
      pipeline +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('proc-search', 'procSearch', 'Search PR number, title, SIP reference, or supplier…', search) +
          UI.filterSelect('proc-stage', 'procStage', ['All'].concat(C.PROC_STAGES).map(function (v) { return { value: v, label: v === 'All' ? 'All stages' : v }; }), stageFilter, 'Filter by procurement stage') +
          '<div class="toolbar-meta">' + (total ? 'Showing ' + rows.length + ' of ' + total + ' procurements' : '') +
          (active && total ? '<button class="link-btn" data-action="proc-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + body +
      '</section>' +
    '</div>';
  }

  AO.actions['proc-clear'] = function () {
    AO.ui.filters.procSearch = '';
    AO.ui.filters.procStage = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  AO.actions['proc-filter-stage'] = function (el) {
    const stage = el.dataset.stage;
    AO.ui.filters.procStage = AO.ui.filters.procStage === stage ? 'All' : stage;
    AO.app.refresh({ preserveFocus: false });
  };

  /* =========================================================
     INVENTORY
     ========================================================= */

  function stockLabel(item) {
    return I.stockStatus(item);
  }

  function renderInventory() {
    const f = filters();
    const summary = I.inventorySummary();
    const items = S().inventory || [];
    const search = f.invSearch || '';
    const kindFilter = f.invKind || 'All';
    const stockFilter = f.invStock || 'All';
    let rows = items.slice().sort(function (a, b) {
      const sa = I.stockStatus(a).key, sb = I.stockStatus(b).key;
      const rank = { out: 0, low: 1, in: 2 };
      if (rank[sa] !== rank[sb]) return rank[sa] - rank[sb];
      return U.byName(a.name, b.name);
    });
    rows = rows.filter(function (it) {
      if (kindFilter !== 'All' && it.kind !== kindFilter) return false;
      const st = I.stockStatus(it).key;
      if (stockFilter === 'Reorder' && st === 'in') return false;
      if (stockFilter === 'In stock' && st !== 'in') return false;
      if (stockFilter === 'Out of stock' && st !== 'out') return false;
      if (search && !U.matches([it.code, it.name, it.category, it.location, it.propertyNo, it.remarks, it.condition].join(' '), search)) return false;
      return true;
    });
    const active = Boolean(search || kindFilter !== 'All' || stockFilter !== 'All');

    const body = !items.length
      ? UI.empty({
          icon: 'package', title: 'No inventory items yet',
          text: 'Add the supplies and equipment you keep on hand. AO Desk will flag items at or below their reorder point.',
          action: '<button class="btn btn-primary" data-action="inventory-new">' + AO.icon('plus', 16) + ' Add first item</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No inventory items match these filters',
            text: 'Try another item type, stock status, or search term.',
            action: '<button class="btn btn-outline btn-sm" data-action="inv-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Item</th><th>Type</th><th>On hand</th><th class="th-right">Reorder point</th><th class="th-right">Unit cost</th><th class="th-right">Stock value</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (it) {
            const st = stockLabel(it);
            const rowCls = st.key === 'out' ? ' class="tr-alert"' : st.key === 'low' ? ' class="tr-warn"' : '';
            const canIssue = U.num(it.onHand) > 0;
            return '<tr' + rowCls + '>' +
              '<td><div class="cell-stack"><div><span class="code-tag">' + esc(it.code || '—') + '</span> <strong class="cell-title">' + esc(it.name) + '</strong></div><span class="cell-sub">' + esc(it.category || 'Uncategorized') + (it.location ? ' · ' + esc(it.location) : '') + (it.propertyNo ? ' · ' + esc(it.propertyNo) : '') + (it.lastStockIn ? ' · Last stock in: +' + U.num(it.lastStockIn.quantity) + ' on ' + esc(U.fmtDate(it.lastStockIn.date)) : '') + '</span></div></td>' +
              '<td>' + UI.badge(it.kind || 'Consumable', it.kind === 'Equipment' ? 'violet' : 'slate') + (it.condition && it.condition !== 'Good' ? '<div class="cell-sub">' + esc(it.condition) + '</div>' : '') + '</td>' +
              '<td><span class="stock-qty stock-qty--' + st.tone + '">' + U.num(it.onHand) + ' <small>' + esc(it.unit || '') + '</small></span><div class="stock-state"><span class="stock-dot stock-dot--' + st.tone + '"></span>' + esc(st.label) + '</div></td>' +
              '<td class="th-right">' + U.num(it.reorderPoint) + '</td>' +
              '<td class="th-right">' + U.peso(it.unitCost) + '</td>' +
              '<td class="th-right"><strong>' + U.peso(U.num(it.onHand) * U.num(it.unitCost)) + '</strong></td>' +
              '<td><div class="row-actions row-actions--wrap">' +
                '<button class="btn btn-soft btn-sm" data-action="inventory-stock-in" data-id="' + esc(it.id) + '" title="Add received stock">' + AO.icon('plus', 14) + ' Stock in</button>' +
                '<button class="btn btn-ghost btn-sm" data-action="issuance-new" data-item="' + esc(it.id) + '"' + (canIssue ? '' : ' disabled title="No stock on hand"') + '>' + AO.icon('arrowUpFromLine', 14) + ' Issue</button>' +
                UI.rowBtn('inventory-edit', it.id, 'edit', 'Edit item') +
                UI.rowBtn('inventory-delete', it.id, 'trash', 'Delete item', 'btn-icon--danger') +
              '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Property & Supply Management', title: 'Inventory',
        subtitle: 'Keep stock levels accurate, spot reorder needs early, and know what your supplies and equipment are worth.',
        actions: '<button class="btn btn-primary" data-action="inventory-new">' + AO.icon('plus', 16) + ' Add item</button>'
      }) +
      tabs('inventory') +
      UI.summaryStrip([
        { label: 'Items tracked', value: String(summary.total), sub: summary.consumables + ' consumables · ' + summary.equipment + ' equipment' },
        { label: 'Total stock value', value: U.pesoCompact(summary.stockValue), sub: 'On-hand quantity × unit cost', tone: 'gold' },
        { label: 'At or below reorder point', value: String(summary.lowCount), tone: summary.outCount ? 'red' : summary.lowCount ? 'amber' : 'green', sub: summary.outCount ? summary.outCount + ' out of stock' : 'No stock-outs' },
        { label: 'Above reorder point', value: String(summary.aboveCount), tone: 'green', sub: 'Healthy stock levels' }
      ]) +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('inv-search', 'invSearch', 'Search item name, code, category, or location…', search) +
          UI.filterSelect('inv-kind', 'invKind', ['All', 'Consumable', 'Equipment'].map(function (v) { return { value: v, label: v === 'All' ? 'All types' : v }; }), kindFilter, 'Filter by item type') +
          UI.filterSelect('inv-stock', 'invStock', [
            { value: 'All', label: 'All stock levels' }, { value: 'In stock', label: 'In stock' },
            { value: 'Reorder', label: 'At / below reorder point' }, { value: 'Out of stock', label: 'Out of stock' }
          ], stockFilter, 'Filter by stock status') +
          '<div class="toolbar-meta">' + (items.length ? 'Showing ' + rows.length + ' of ' + items.length + ' items' : '') +
          (active && items.length ? '<button class="link-btn" data-action="inv-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + body +
      '</section>' +
    '</div>';
  }

  AO.actions['inv-clear'] = function () {
    AO.ui.filters.invSearch = '';
    AO.ui.filters.invKind = 'All';
    AO.ui.filters.invStock = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  /* =========================================================
     ISSUANCES
     ========================================================= */

  function renderIssuances() {
    const f = filters();
    const summary = I.issuanceSummary();
    const all = S().issuances || [];
    const search = f.issSearch || '';
    const docFilter = f.issDoc || 'All';
    let rows = all.slice().sort(function (a, b) {
      const ad = a.date || '', bd = b.date || '';
      if (ad !== bd) return ad < bd ? 1 : -1;
      return U.byName(a.refNo || '', b.refNo || '') * -1;
    });
    rows = rows.filter(function (r) {
      if (docFilter !== 'All' && r.docType !== docFilter) return false;
      const it = I.item(r.itemId);
      if (search && !U.matches([r.refNo, r.issuedTo, r.designation, r.purpose, r.remarks, r.docType, it ? it.name : '', it ? it.code : ''].join(' '), search)) return false;
      return true;
    });
    const active = Boolean(search || docFilter !== 'All');

    const docTone = { ICS: 'blue', PAR: 'violet', RIS: 'slate' };
    const body = !all.length
      ? UI.empty({
          icon: 'arrowUpFromLine', title: 'No issuances recorded yet',
          text: 'Record supplies or equipment issued to staff. Stock on hand is reduced automatically — and restored if you delete a record.',
          action: '<button class="btn btn-primary" data-action="issuance-new">' + AO.icon('plus', 16) + ' Record first issuance</button>'
        })
      : (!rows.length
        ? UI.empty({
            icon: 'search', title: 'No issuances match these filters',
            text: 'Try another document type or search term.',
            action: '<button class="btn btn-outline btn-sm" data-action="iss-clear">Clear filters</button>'
          })
        : '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Reference & date</th><th>Item issued</th><th class="th-right">Qty</th><th>Issued to</th><th>Purpose</th><th class="th-actions">Actions</th></tr></thead>' +
          '<tbody>' + rows.map(function (r) {
            const it = I.item(r.itemId);
            return '<tr>' +
              '<td><div class="cell-stack"><div><span class="mono ref-strong">' + esc(r.refNo || '—') + '</span> ' + UI.badge(r.docType || '—', docTone[r.docType] || 'slate') + '</div><span class="cell-sub">' + esc(U.fmtDate(r.date)) + '</span></div></td>' +
              '<td><strong class="cell-title">' + esc(it ? it.name : 'Item removed') + '</strong><div class="cell-sub">' + (it ? esc(it.code) + ' · ' + esc(it.category || '') : '') + '</div></td>' +
              '<td class="th-right"><strong>' + U.num(r.quantity) + '</strong> <span class="muted">' + esc(it ? (it.unit || '') : '') + '</span></td>' +
              '<td><div class="person-cell person-cell--plain">' + UI.avatar(r.issuedTo || '?', { small: true }) + '<div><strong>' + esc(r.issuedTo || '—') + '</strong><div class="cell-sub">' + esc(r.designation || '') + '</div></div></div></td>' +
              '<td>' + (r.purpose ? esc(U.truncate(r.purpose, 46)) : '<span class="muted">—</span>') + (r.remarks ? '<div class="cell-sub">' + esc(U.truncate(r.remarks, 40)) + '</div>' : '') + '</td>' +
              '<td><div class="row-actions">' + UI.rowBtn('issuance-edit', r.id, 'edit', 'Edit issuance') + UI.rowBtn('issuance-delete', r.id, 'trash', 'Delete issuance & restore stock', 'btn-icon--danger') + '</div></td>' +
            '</tr>';
          }).join('') + '</tbody></table></div>');

    return '<div class="view">' +
      UI.pageHead({
        eyebrow: 'Property & Supply Management', title: 'Issuances',
        subtitle: 'Record ICS, PAR, and RIS issuances to staff. Stock levels update automatically with every transaction.',
        actions: '<button class="btn btn-primary" data-action="issuance-new">' + AO.icon('plus', 16) + ' Issue supplies / equipment</button>'
      }) +
      tabs('issuances') +
      UI.summaryStrip([
        { label: 'Issuances recorded', value: String(summary.total), tone: 'blue', sub: summary.thisMonth + ' this month' },
        { label: 'Total quantity issued', value: String(summary.quantity), sub: 'Across all recorded issuances' },
        { label: 'Recipients', value: String(summary.recipients), sub: 'Unique staff members' },
        { label: 'PAR · ICS records', value: summary.par + ' · ' + summary.ics, sub: 'Property Accountability · Inventory Custodian' }
      ]) +
      '<section class="card">' +
        '<div class="toolbar">' +
          UI.filterSearch('iss-search', 'issSearch', 'Search reference, recipient, item, or purpose…', search) +
          UI.filterSelect('iss-doc', 'issDoc', ['All', 'ICS', 'PAR', 'RIS'].map(function (v) { return { value: v, label: v === 'All' ? 'All document types' : v }; }), docFilter, 'Filter by document type') +
          '<div class="toolbar-meta">' + (all.length ? 'Showing ' + rows.length + ' of ' + all.length + ' issuances' : '') +
          (active && all.length ? '<button class="link-btn" data-action="iss-clear">Clear filters</button>' : '') + '</div>' +
        '</div>' + body +
      '</section>' +
      '<div class="tip-row"><div class="tip">' + AO.icon('info', 16) + '<span><strong>ICS</strong> — Inventory Custodian Slip for consumable supplies. <strong>PAR</strong> — Property Acknowledgement Receipt for equipment. <strong>RIS</strong> — Requisition and Issue Slip for requested supplies. Deleting an issuance returns its quantity to stock.</span></div></div>' +
    '</div>';
  }

  AO.actions['iss-clear'] = function () {
    AO.ui.filters.issSearch = '';
    AO.ui.filters.issDoc = 'All';
    AO.app.refresh({ preserveFocus: false });
  };

  AO.views = AO.views || {};
  AO.views.propertyProcurement = { render: renderProcurement };
  AO.views.propertyInventory = { render: renderInventory };
  AO.views.propertyIssuances = { render: renderIssuances };
})();
