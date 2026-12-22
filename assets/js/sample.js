/* AO Desk — sample workspace builder (dates are relative to the day it is loaded) */
(function () {
  const AO = window.AO;
  const C = AO.Constants;
  const U = AO.Utils;

  function endByWorkingDays(start, count) {
    let cur = start;
    let seen = 0;
    let guard = 0;
    while (guard < 400) {
      const d = U.parseDate(cur);
      const day = d.getDay();
      if (day !== 0 && day !== 6) seen++;
      if (seen >= count) return cur;
      cur = U.addDays(cur, 1);
      guard++;
    }
    return cur;
  }

  AO.buildSampleState = function (metaOverrides) {
    const today = U.todayISO();
    const Y = U.currentYear();
    const month = Number(today.slice(5, 7));
    const prevMonthKey = U.addMonths(today, -1).slice(0, 7);
    const prevMonthLabel = U.monthLabel(prevMonthKey);
    const thisMonthLabel = U.monthLabel(U.currentMonth());
    const quarter = 'Q' + (Math.floor((month - 1) / 3) + 1) + ' ' + Y;
    const schoolYear = month >= 5 ? Y + '–' + (Y + 1) : (Y - 1) + '–' + Y;
    const T = function (n) { return U.addDays(today, n); };

    function makeDocs(missing, na) {
      const docs = {};
      missing = missing || [];
      na = na || [];
      C.DOC_KEYS.forEach(function (k) {
        docs[k] = missing.indexOf(k) !== -1 ? false : (na.indexOf(k) !== -1 ? 'na' : true);
      });
      return docs;
    }

    const employees = [
      { id: 'emp1', empNo: 'EMP-001', name: 'Maria Clara R. Santos', position: 'Master Teacher II', employmentStatus: 'Permanent', dateHired: '2012-06-04', salaryGrade: 19, step: 6, email: 'mc.santos@example.ph', phone: '0917 000 0101', docs: makeDocs([]), notes: 'Reading coordinator.' },
      { id: 'emp2', empNo: 'EMP-002', name: 'Juan Miguel A. Dela Cruz', position: 'Teacher III', employmentStatus: 'Permanent', dateHired: '2016-06-06', salaryGrade: 13, step: 4, email: 'jm.delacruz@example.ph', phone: '0917 000 0102', docs: makeDocs(['rating']), notes: 'Math department lead.' },
      { id: 'emp3', empNo: 'EMP-003', name: 'Ana Sofia M. Reyes', position: 'Teacher I', employmentStatus: 'Permanent', dateHired: '2023-08-07', salaryGrade: 11, step: 1, email: 'as.reyes@example.ph', phone: '0917 000 0103', docs: makeDocs(['saln', 'medical', 'clearance', 'rating']), notes: 'For updating of 201 file requirements.' },
      { id: 'emp4', empNo: 'EMP-004', name: 'Mark Anthony B. Bautista', position: 'Teacher II', employmentStatus: 'Permanent', dateHired: '2019-06-03', salaryGrade: 12, step: 3, email: 'ma.bautista@example.ph', phone: '0917 000 0104', docs: makeDocs([]), notes: 'Science coordinator.' },
      { id: 'emp5', empNo: 'EMP-005', name: 'Liza Marie C. Gonzales', position: 'Teacher I', employmentStatus: 'Contractual', dateHired: '2024-08-05', salaryGrade: 11, step: 1, email: 'lm.gonzales@example.ph', phone: '0917 000 0105', docs: makeDocs(['clearance', 'medical', 'rating', 'designation']), notes: 'Contract renewal due before end of school year.' },
      { id: 'emp6', empNo: 'EMP-006', name: 'Ricardo D. Villanueva', position: 'School Principal II', employmentStatus: 'Permanent', dateHired: '2005-06-01', salaryGrade: 23, step: 8, email: 'r.villanueva@example.ph', phone: '0917 000 0106', docs: makeDocs([]), notes: 'Retirement planning discussion scheduled.' },
      { id: 'emp7', empNo: 'EMP-007', name: 'Elena Mae T. Robles', position: 'Teacher III', employmentStatus: 'Permanent', dateHired: '2014-06-02', salaryGrade: 13, step: 5, email: 'em.robles@example.ph', phone: '0917 000 0107', docs: makeDocs(['saln']), notes: 'Grade 6 adviser.' },
      { id: 'emp8', empNo: 'EMP-008', name: 'Paulo Gabriel S. Lim', position: 'Teacher I', employmentStatus: 'Permanent', dateHired: '2022-08-01', salaryGrade: 11, step: 2, email: 'pg.lim@example.ph', phone: '0917 000 0108', docs: makeDocs([]), notes: 'School ICT coordinator.' },
      { id: 'emp9', empNo: 'EMP-009', name: 'Jasmine Faith D. Aquino', position: 'Teacher II', employmentStatus: 'Permanent', dateHired: '2020-06-01', salaryGrade: 12, step: 3, email: 'jf.aquino@example.ph', phone: '0917 000 0109', docs: makeDocs(['clearance'], ['designation']), notes: 'Reading intervention teacher.' },
      { id: 'emp10', empNo: 'EMP-010', name: 'Ramon C. Mercado', position: 'Administrative Assistant II', employmentStatus: 'Permanent', dateHired: '2017-06-05', salaryGrade: 8, step: 4, email: 'rc.mercado@example.ph', phone: '0917 000 0110', docs: makeDocs([], ['license']), notes: 'Property custodian support.' }
    ];

    const dtr = [
      { id: 'dtr1', employeeId: 'emp1', month: today.slice(0, 7), daysWorked: 22, tardiness: 0, undertime: 0, absences: 0, leaveDays: 0, status: 'Submitted', remarks: '' },
      { id: 'dtr2', employeeId: 'emp2', month: today.slice(0, 7), daysWorked: 21, tardiness: 5, undertime: 0, absences: 0, leaveDays: 1, status: 'Submitted', remarks: '' },
      { id: 'dtr3', employeeId: 'emp3', month: today.slice(0, 7), daysWorked: 20, tardiness: 18, undertime: 0, absences: 0, leaveDays: 2, status: 'For Signature', remarks: 'For adviser signature.' },
      { id: 'dtr4', employeeId: 'emp4', month: today.slice(0, 7), daysWorked: 22, tardiness: 0, undertime: 0, absences: 0, leaveDays: 0, status: 'Submitted', remarks: '' },
      { id: 'dtr5', employeeId: 'emp5', month: today.slice(0, 7), daysWorked: 21, tardiness: 12, undertime: 10, absences: 0, leaveDays: 0, status: 'For Signature', remarks: 'For signature.' },
      { id: 'dtr6', employeeId: 'emp6', month: today.slice(0, 7), daysWorked: 22, tardiness: 0, undertime: 0, absences: 0, leaveDays: 0, status: 'Submitted', remarks: '' },
      { id: 'dtr7', employeeId: 'emp7', month: today.slice(0, 7), daysWorked: 22, tardiness: 0, undertime: 0, absences: 0, leaveDays: 0, status: 'Submitted', remarks: '' },
      { id: 'dtr8', employeeId: 'emp8', month: today.slice(0, 7), daysWorked: 22, tardiness: 0, undertime: 0, absences: 0, leaveDays: 0, status: 'For Consolidation', remarks: 'Awaiting submission from employee.' },
      { id: 'dtr9', employeeId: 'emp9', month: today.slice(0, 7), daysWorked: 21, tardiness: 7, undertime: 0, absences: 0, leaveDays: 1, status: 'For Consolidation', remarks: '' },
      { id: 'dtr10', employeeId: 'emp10', month: today.slice(0, 7), daysWorked: 22, tardiness: 0, undertime: 0, absences: 0, leaveDays: 0, status: 'Submitted', remarks: '' },
      { id: 'dtr11', employeeId: 'emp3', month: prevMonthKey, daysWorked: 22, tardiness: 0, undertime: 0, absences: 0, leaveDays: 0, status: 'Submitted', remarks: '' },
      { id: 'dtr12', employeeId: 'emp5', month: prevMonthKey, daysWorked: 21, tardiness: 0, undertime: 0, absences: 0, leaveDays: 1, status: 'Submitted', remarks: '' }
    ];

    const vStart = T(5);
    const sStart = T(-1);
    const mStart = T(20);
    const spStart = T(15);
    const pastStart = endByWorkingDays(T(-20), 1);
    const disStart = T(-12);

    const leaves = [
      { id: 'lv1', employeeId: 'emp5', leaveType: 'Sick Leave', startDate: sStart, endDate: endByWorkingDays(sStart, 2), days: 2, payType: 'With Pay', status: 'For Action', filedDate: today, remarks: 'Medical certificate attached.' },
      { id: 'lv2', employeeId: 'emp4', leaveType: 'Vacation Leave', startDate: vStart, endDate: endByWorkingDays(vStart, 3), days: 3, payType: 'With Pay', status: 'Filed', filedDate: T(-2), remarks: '' },
      { id: 'lv3', employeeId: 'emp10', leaveType: 'Special Privilege Leave', startDate: spStart, endDate: endByWorkingDays(spStart, 3), days: 3, payType: 'With Pay', status: 'Approved', filedDate: T(-6), remarks: 'Personal matters.' },
      { id: 'lv4', employeeId: 'emp3', leaveType: 'Maternity Leave', startDate: mStart, endDate: U.addDays(mStart, 104), days: 105, payType: 'With Pay', status: 'Approved', filedDate: T(-10), remarks: 'RA 11210 — 105 days.' },
      { id: 'lv5', employeeId: 'emp8', leaveType: 'Sick Leave', startDate: disStart, endDate: endByWorkingDays(disStart, 1), days: 1, payType: 'Without Pay', status: 'Disapproved', filedDate: T(-14), remarks: 'No remaining sick leave credits (sample).' },
      { id: 'lv6', employeeId: 'emp1', leaveType: 'Vacation Leave', startDate: pastStart, endDate: endByWorkingDays(pastStart, 3), days: 3, payType: 'With Pay', status: 'Approved', filedDate: T(-26), remarks: '' }
    ];

    const benefitCases = [
      { id: 'ben1', type: 'Maternity', employeeId: 'emp3', summary: 'Maternity leave — 105 days (return-to-work)', targetDate: T(125), status: 'For Filing', agency: 'HRMO / Division', notes: 'Leave starts ' + U.fmtDate(mStart) + '; check PhilHealth requirements with the employee.' },
      { id: 'ben2', type: 'Step Increment', employeeId: 'emp2', summary: 'Step increment eligibility — next step after 3 years', targetDate: T(45), status: 'For Computation', agency: 'HRMO / Division', notes: 'Verify performance ratings and service record before filing.' },
      { id: 'ben3', type: 'Retirement', employeeId: 'emp6', summary: 'Optional retirement (RA 8291) — age 60 + 15 years', targetDate: T(210), status: 'For Computation', agency: 'GSIS', notes: 'Request GSIS service record and schedule a retirement briefing.' }
    ];

    const agencyRequests = [
      { id: 'ag1', agency: 'GSIS', employeeId: 'emp6', subject: 'Retirement claim briefing and service record check', referenceNo: 'GSIS-' + Y + '-0142', dueDate: T(10), status: 'In Process', remarks: '' },
      { id: 'ag2', agency: 'Pag-IBIG', employeeId: 'emp10', subject: 'Update member records and contribution posting', referenceNo: 'PAGIBIG-' + Y + '-0087', dueDate: T(7), status: 'For Follow-up', remarks: '' },
      { id: 'ag3', agency: 'PhilHealth', employeeId: 'emp3', subject: 'Maternity benefit requirements and facility check', referenceNo: 'PHIC-' + Y + '-0215', dueDate: T(14), status: 'Pending', remarks: '' },
      { id: 'ag4', agency: 'GSIS', employeeId: 'emp2', subject: 'Service record verification for step increment', referenceNo: 'GSIS-' + Y + '-0139', dueDate: T(-3), status: 'For Follow-up', remarks: 'Follow up with GSIS servicing branch.' }
    ];

    const procurements = [
      { id: 'pr1', prNo: 'PR-' + Y + '-001', title: 'Repair of Grade 3 classroom roof', sipRef: 'SIP 2026–2028 · Learning Environment', category: 'Repairs & Maintenance', mode: 'Small Value Procurement', supplier: 'ABC Builders', amount: 85000, stage: 'Inspected', targetDate: T(5), remarks: 'For final acceptance and payment processing.' },
      { id: 'pr2', prNo: 'PR-' + Y + '-002', title: 'Reading intervention kits and manipulatives', sipRef: 'SIP 2026–2028 · Reading Program', category: 'Supplies & Materials', mode: 'Small Value Procurement', supplier: 'EduKit Trading', amount: 120000, stage: 'PO / Contract', targetDate: T(18), remarks: '50% advance subject to liquidation.' },
      { id: 'pr3', prNo: 'PR-' + Y + '-003', title: 'Office and classroom supplies (Q4)', sipRef: 'SIP 2026–2028 · Instructional Materials', category: 'Supplies & Materials', mode: 'Shopping', supplier: '', amount: 64800, stage: 'Canvassing', targetDate: T(4), remarks: 'Three quotations requested.' },
      { id: 'pr4', prNo: 'PR-' + Y + '-004', title: 'Repair of school comfort rooms', sipRef: 'SIP 2026–2028 · WASH Facilities', category: 'Repairs & Maintenance', mode: 'Small Value Procurement', supplier: 'R&M Construction', amount: 120000, stage: 'Delivered', targetDate: T(-2), remarks: 'Delivered; schedule joint inspection with the school head.' },
      { id: 'pr5', prNo: 'PR-' + Y + '-005', title: 'Library books and references', sipRef: 'SIP 2026–2028 · Reading Program', category: 'Supplies & Materials', mode: 'Shopping', supplier: 'Page Turner Books', amount: 45000, stage: 'Completed', targetDate: T(-20), remarks: 'Inspected and accepted.' },
      { id: 'pr6', prNo: 'PR-' + Y + '-006', title: 'Repainting of school perimeter fence', sipRef: 'SIP 2026–2028 · Learning Environment', category: 'Repairs & Maintenance', mode: 'Small Value Procurement', supplier: '', amount: 35000, stage: 'Planned', targetDate: T(25), remarks: 'Include in the next batch of purchase requests.' }
    ];

    const inventory = [
      { id: 'inv1', code: 'SUP-001', name: 'Bond paper, A4 (ream)', kind: 'Consumable', category: 'Office Supplies', unit: 'ream', onHand: 18, reorderPoint: 15, unitCost: 245, location: 'Supply Room A', condition: 'Good', propertyNo: '', remarks: '' },
      { id: 'inv2', code: 'SUP-002', name: 'Ballpen, black (piece)', kind: 'Consumable', category: 'Office Supplies', unit: 'pc', onHand: 8, reorderPoint: 20, unitCost: 12, location: 'Supply Room A', condition: 'Good', propertyNo: '', remarks: 'Reorder for Q4.' },
      { id: 'inv3', code: 'SUP-003', name: 'Disinfectant liquid, 1L (bottle)', kind: 'Consumable', category: 'Cleaning Supplies', unit: 'bottle', onHand: 3, reorderPoint: 6, unitCost: 180, location: 'Supply Room B', condition: 'Good', propertyNo: '', remarks: '' },
      { id: 'inv4', code: 'SUP-004', name: 'Whiteboard marker, black (box)', kind: 'Consumable', category: 'Office Supplies', unit: 'box', onHand: 24, reorderPoint: 10, unitCost: 150, location: 'Supply Room A', condition: 'Good', propertyNo: '', remarks: '' },
      { id: 'inv5', code: 'SUP-005', name: 'Folder, long (pack)', kind: 'Consumable', category: 'Office Supplies', unit: 'pack', onHand: 30, reorderPoint: 12, unitCost: 85, location: 'Supply Room A', condition: 'Good', propertyNo: '', remarks: '' },
      { id: 'inv6', code: 'SUP-006', name: 'First aid kit (set)', kind: 'Consumable', category: 'Medical & Safety', unit: 'set', onHand: 4, reorderPoint: 2, unitCost: 650, location: 'School Clinic', condition: 'Good', propertyNo: '', remarks: '' },
      { id: 'inv7', code: 'EQP-001', name: 'Laptop, 8GB RAM / 512GB SSD (unit)', kind: 'Equipment', category: 'ICT Equipment', unit: 'unit', onHand: 6, reorderPoint: 4, unitCost: 42000, location: 'Computer Laboratory', condition: 'Good', propertyNo: 'PROP-2023-011 to 016', remarks: '' },
      { id: 'inv8', code: 'EQP-002', name: 'Printer, A4 inkjet (unit)', kind: 'Equipment', category: 'ICT Equipment', unit: 'unit', onHand: 2, reorderPoint: 2, unitCost: 9500, location: 'Admin Office', condition: 'For Repair', propertyNo: 'PROP-2022-008 to 009', remarks: 'One unit for repair.' },
      { id: 'inv9', code: 'EQP-003', name: 'Monobloc table (unit)', kind: 'Equipment', category: 'Furniture & Fixtures', unit: 'unit', onHand: 12, reorderPoint: 5, unitCost: 1800, location: 'Covered Court', condition: 'Good', propertyNo: 'PROP-2021-031 to 042', remarks: '' },
      { id: 'inv10', code: 'EQP-004', name: 'Electric fan, wall-mounted (unit)', kind: 'Equipment', category: 'Electrical & Hardware', unit: 'unit', onHand: 1, reorderPoint: 3, unitCost: 3200, location: 'Grade 5 Classroom', condition: 'Good', propertyNo: 'PROP-2020-019', remarks: '' }
    ];

    const issuances = [
      { id: 'iss1', date: T(-1), itemId: 'inv1', quantity: 2, issuedTo: 'Elena Mae T. Robles', designation: 'Grade 6 Adviser', refNo: 'ICS-' + Y + '-012', docType: 'ICS', purpose: 'Classroom printing and modules', remarks: '' },
      { id: 'iss2', date: T(-2), itemId: 'inv2', quantity: 5, issuedTo: 'Paulo Gabriel S. Lim', designation: 'Teacher I', refNo: 'ICS-' + Y + '-011', docType: 'ICS', purpose: 'Quiz and worksheet reproduction', remarks: '' },
      { id: 'iss3', date: T(-5), itemId: 'inv7', quantity: 1, issuedTo: 'Jasmine Faith D. Aquino', designation: 'Teacher II', refNo: 'PAR-' + Y + '-007', docType: 'PAR', purpose: 'Blended learning and reading intervention', remarks: '' },
      { id: 'iss4', date: T(-8), itemId: 'inv3', quantity: 2, issuedTo: 'Ramon C. Mercado', designation: 'Administrative Assistant II', refNo: 'ICS-' + Y + '-009', docType: 'ICS', purpose: 'Comfort room sanitation', remarks: '' }
    ];

    const budgets = [
      { id: 'bud1', year: Y, category: C.MOOE_CATEGORIES[0], allotment: 180000 },
      { id: 'bud2', year: Y, category: C.MOOE_CATEGORIES[1], allotment: 120000 },
      { id: 'bud3', year: Y, category: C.MOOE_CATEGORIES[2], allotment: 90000 },
      { id: 'bud4', year: Y, category: C.MOOE_CATEGORIES[3], allotment: 150000 },
      { id: 'bud5', year: Y, category: C.MOOE_CATEGORIES[4], allotment: 45000 },
      { id: 'bud6', year: Y, category: C.MOOE_CATEGORIES[5], allotment: 80000 },
      { id: 'bud7', year: Y, category: C.MOOE_CATEGORIES[6], allotment: 36000 },
      { id: 'bud8', year: Y, category: C.MOOE_CATEGORIES[7], allotment: 60000 }
    ];

    const disbursements = [
      {
        id: 'dis1', date: T(-18), refNo: 'DV-' + Y + '-041', payee: 'San Vicente Electric Cooperative',
        particular: 'Electricity — ' + prevMonthLabel, category: C.MOOE_CATEGORIES[2], amount: 12450.50,
        fundSource: 'MOOE', stage: 'Submitted', disbursedDate: T(-17), liquidationDue: U.addDays(T(-17), 30),
        liquidatedDate: T(-12), submittedDate: T(-10), remarks: ''
      },
      {
        id: 'dis2', date: T(-14), refNo: 'DV-' + Y + '-045', payee: 'Page Turner Books',
        particular: 'Library books and references (PR-' + Y + '-005)', category: C.MOOE_CATEGORIES[0], amount: 45000,
        fundSource: 'MOOE', stage: 'Liquidated', disbursedDate: T(-12), liquidationDue: U.addDays(T(-12), 30),
        liquidatedDate: T(-8), submittedDate: '', remarks: ''
      },
      {
        id: 'dis3', date: T(-12), refNo: 'DV-' + Y + '-048', payee: 'ABC Builders',
        particular: 'Partial payment — roof repair (PR-' + Y + '-001)', category: C.MOOE_CATEGORIES[3], amount: 42500,
        fundSource: 'MOOE', stage: 'Disbursed', disbursedDate: T(-10), liquidationDue: U.addDays(T(-10), 30),
        liquidatedDate: '', submittedDate: '', remarks: ''
      },
      {
        id: 'dis4', date: T(-28), refNo: 'DV-' + Y + '-051', payee: 'R&M Construction',
        particular: 'Partial payment — comfort room repair (PR-' + Y + '-004)', category: C.MOOE_CATEGORIES[3], amount: 60000,
        fundSource: 'MOOE', stage: 'Disbursed', disbursedDate: T(-27), liquidationDue: U.addDays(T(-27), 30),
        liquidatedDate: '', submittedDate: '', remarks: 'Liquidation due soon.'
      },
      {
        id: 'dis5', date: T(-39), refNo: 'DV-' + Y + '-052', payee: 'San Vicente Water District',
        particular: 'Water — ' + prevMonthLabel, category: C.MOOE_CATEGORIES[2], amount: 3280,
        fundSource: 'MOOE', stage: 'Disbursed', disbursedDate: T(-38), liquidationDue: U.addDays(T(-38), 30),
        liquidatedDate: '', submittedDate: '', remarks: 'Follow up liquidation documents.'
      },
      {
        id: 'dis6', date: T(-2), refNo: 'DV-' + Y + '-058', payee: 'EduKit Trading',
        particular: 'Reading intervention kits — 50% upon delivery (PR-' + Y + '-002)', category: C.MOOE_CATEGORIES[0], amount: 120000,
        fundSource: 'MOOE', stage: 'Obligated', disbursedDate: '', liquidationDue: '',
        liquidatedDate: '', submittedDate: '', remarks: 'Awaiting delivery before disbursement.'
      },
      {
        id: 'dis7', date: T(-9), refNo: 'DV-' + Y + '-057', payee: 'Sta. Maria Transport Services',
        particular: 'Training venue and transport — mid-year review', category: C.MOOE_CATEGORIES[5], amount: 18500,
        fundSource: 'MOOE', stage: 'Liquidated', disbursedDate: T(-7), liquidationDue: U.addDays(T(-7), 30),
        liquidatedDate: T(-3), submittedDate: '', remarks: ''
      },
      {
        id: 'dis8', date: T(-25), refNo: 'DV-' + Y + '-044', payee: 'San Vicente Internet Solutions',
        particular: 'Internet subscription — ' + prevMonthLabel, category: C.MOOE_CATEGORIES[6], amount: 2499,
        fundSource: 'MOOE', stage: 'Submitted', disbursedDate: T(-24), liquidationDue: U.addDays(T(-24), 30),
        liquidatedDate: T(-18), submittedDate: T(-16), remarks: ''
      },
      {
        id: 'dis9', date: T(-5), refNo: 'DV-' + Y + '-059', payee: 'Office Warehouse',
        particular: 'Office supplies replenishment', category: C.MOOE_CATEGORIES[1], amount: 15800,
        fundSource: 'MOOE', stage: 'Disbursed', disbursedDate: T(-4), liquidationDue: U.addDays(T(-4), 30),
        liquidatedDate: '', submittedDate: '', remarks: ''
      },
      {
        id: 'dis10', date: T(-29), refNo: 'DV-' + Y + '-040', payee: "Jun's Janitorial Services",
        particular: 'Janitorial services — ' + prevMonthLabel, category: C.MOOE_CATEGORIES[7], amount: 12000,
        fundSource: 'MOOE', stage: 'Submitted', disbursedDate: T(-27), liquidationDue: U.addDays(T(-27), 30),
        liquidatedDate: T(-20), submittedDate: T(-18), remarks: ''
      }
    ];

    const submissions = [
      { id: 'sub1', title: C.SDO_DOCS[0], period: prevMonthLabel, dueDate: T(-8), submittedDate: T(-10), receivedBy: 'SDO Accounting Unit', remarks: '' },
      { id: 'sub2', title: C.SDO_DOCS[1], period: prevMonthLabel, dueDate: T(-8), submittedDate: T(-10), receivedBy: 'SDO Cashiering Unit', remarks: '' },
      { id: 'sub3', title: C.SDO_DOCS[2], period: prevMonthLabel, dueDate: T(3), submittedDate: '', receivedBy: '', remarks: 'For bank confirmation.' },
      { id: 'sub4', title: C.SDO_DOCS[3], period: quarter, dueDate: T(-2), submittedDate: '', receivedBy: '', remarks: 'Awaiting final review of unliquidated disbursements.' },
      { id: 'sub5', title: C.SDO_DOCS[4], period: prevMonthLabel, dueDate: T(12), submittedDate: '', receivedBy: '', remarks: '' },
      { id: 'sub6', title: C.SDO_DOCS[5], period: quarter, dueDate: T(20), submittedDate: '', receivedBy: '', remarks: '' }
    ];

    const tasks = [
      { id: 'task1', title: 'Submit MOOE Utilization Report to SDO', module: 'Finance', priority: 'High', dueDate: T(-2), status: 'Open', notes: 'Attach the latest budget utilization summary and liquidation status.' },
      { id: 'task2', title: 'Follow up unliquidated cash advance — water bill', module: 'Finance', priority: 'High', dueDate: T(-1), status: 'Open', notes: 'Request official receipt and liquidation documents from the payee.' },
      { id: 'task3', title: 'Consolidate ' + thisMonthLabel + ' DTRs and follow up signatures', module: 'Personnel', priority: 'High', dueDate: T(2), status: 'Open', notes: 'Two DTRs are still for signature and two are for consolidation.' },
      { id: 'task4', title: 'Prepare PR for ballpen and disinfectant restock', module: 'Property & Supply', priority: 'Medium', dueDate: T(4), status: 'Open', notes: 'Check stock card and include in the next purchase request batch.' },
      { id: 'task5', title: 'Validate 201 file requirements of new teachers', module: 'Personnel', priority: 'Medium', dueDate: T(6), status: 'Open', notes: 'Complete missing SALN, medical, clearance, and performance rating.' },
      { id: 'task6', title: 'Update GSIS records for retiring personnel', module: 'Personnel', priority: 'Low', dueDate: T(10), status: 'Open', notes: '' },
      { id: 'task7', title: 'File ' + prevMonthLabel + ' RCI and MRD', module: 'Finance', priority: 'High', dueDate: T(-9), status: 'Done', notes: '' }
    ];

    const state = {
      meta: Object.assign({
        version: 1,
        onboarded: true,
        isSample: true,
        createdAt: U.nowISO(),
        updatedAt: U.nowISO(),
        schoolName: 'San Vicente Elementary School',
        schoolId: '123456',
        division: 'Schools Division Office of San Vicente',
        district: 'District I',
        aoName: 'Ana Marie R. Dela Cruz',
        aoTitle: 'Administrative Officer II',
        schoolYear: schoolYear,
        liquidationDays: 30
      }, metaOverrides || {}),
      employees: employees,
      dtr: dtr,
      leaves: leaves,
      benefitCases: benefitCases,
      agencyRequests: agencyRequests,
      procurements: procurements,
      inventory: inventory,
      issuances: issuances,
      budgets: budgets,
      disbursements: disbursements,
      submissions: submissions,
      tasks: tasks
    };

    return state;
  };
})();
