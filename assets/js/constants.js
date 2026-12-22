/* AO Desk — shared constants */
(function () {
  const AO = window.AO;
  const C = {};

  C.DOCS = [
    { key: 'pds', label: 'PDS (updated)' },
    { key: 'appointment', label: 'Appointment / Contract' },
    { key: 'oath', label: 'Oath of Office' },
    { key: 'saln', label: 'SALN (latest)' },
    { key: 'service', label: 'Service Record' },
    { key: 'clearance', label: 'NBI / Police Clearance' },
    { key: 'medical', label: 'Medical Certificate' },
    { key: 'education', label: 'TOR / Diploma' },
    { key: 'license', label: 'PRC ID / License (if applicable)' },
    { key: 'designation', label: 'Designation / Office Order' },
    { key: 'rating', label: 'Latest Performance Rating' },
    { key: 'other', label: 'Other requirement' }
  ];
  C.DOC_KEYS = C.DOCS.map(function (d) { return d.key; });

  C.EMPLOYMENT_STATUSES = ['Permanent', 'Provisional', 'Contractual', 'Substitute', 'Casual', 'Separated'];

  C.LEAVE_TYPES = [
    { value: 'Vacation Leave', mode: 'working' },
    { value: 'Sick Leave', mode: 'working' },
    { value: 'Maternity Leave', mode: 'calendar' },
    { value: 'Paternity Leave', mode: 'calendar' },
    { value: 'Solo Parent Leave', mode: 'working' },
    { value: 'Special Privilege Leave', mode: 'working' },
    { value: 'Study Leave', mode: 'working' },
    { value: 'Emergency / Force Majeure Leave', mode: 'working' },
    { value: 'Other', mode: 'working' }
  ];
  C.LEAVE_TYPE_VALUES = C.LEAVE_TYPES.map(function (t) { return t.value; });
  C.LEAVE_STATUSES = ['Draft', 'Filed', 'For Action', 'Approved', 'Disapproved', 'Cancelled'];
  C.LEAVE_PENDING = ['Draft', 'Filed', 'For Action'];
  C.PAY_TYPES = ['With Pay', 'Without Pay'];

  C.BENEFIT_TYPES = ['Maternity', 'Step Increment', 'Retirement'];
  C.BENEFIT_STATUSES = ['For Computation', 'For Filing', 'Submitted', 'Completed', 'On Hold'];
  C.BENEFIT_AGENCIES = ['HRMO / Division', 'GSIS', 'PhilHealth', 'Pag-IBIG', 'School Head', 'Other'];

  C.AGENCIES = ['GSIS', 'PhilHealth', 'Pag-IBIG', 'Other'];
  C.AGENCY_STATUSES = ['Pending', 'In Process', 'For Follow-up', 'Completed'];

  C.PROC_STAGES = ['Planned', 'PR Prepared', 'Canvassing', 'PO / Contract', 'Delivered', 'Inspected', 'Completed'];
  C.PROC_CATEGORIES = ['Repairs & Maintenance', 'Supplies & Materials', 'Equipment', 'ICT & Connectivity', 'Training & Venue', 'Utilities', 'Other Services'];
  C.PROC_MODES = ['Small Value Procurement', 'Shopping', 'Public Bidding', 'Direct Contracting', 'Agency-to-Agency', 'Lease of Venue', 'Other'];

  C.INVENTORY_KINDS = ['Consumable', 'Equipment'];
  C.INVENTORY_CATEGORIES = ['Office Supplies', 'Cleaning Supplies', 'Teaching & Learning Materials', 'ICT Equipment', 'Furniture & Fixtures', 'Electrical & Hardware', 'Medical & Safety', 'Other'];
  C.CONDITIONS = ['Good', 'For Repair', 'Unserviceable', 'For Disposal'];
  C.ISSUANCE_DOCS = ['ICS', 'PAR', 'RIS'];

  C.MOOE_CATEGORIES = [
    'Teaching & Learning Materials',
    'School & Office Supplies',
    'Utilities',
    'Repairs & Maintenance',
    'Travel & Transportation',
    'Trainings & Seminars',
    'Communication',
    'Janitorial & Security Services',
    'Health & Safety',
    'Other MOOE Expenses'
  ];
  C.FUND_SOURCES = ['MOOE', 'SEF', 'Donation / Grants', 'PTA / LGU Support', 'Other'];
  C.DISB_STAGES = ['Obligated', 'Disbursed', 'Liquidated', 'Submitted', 'Cancelled'];
  C.DISB_NEXT = { 'Obligated': 'Disbursed', 'Disbursed': 'Liquidated', 'Liquidated': 'Submitted' };
  C.DISB_NEXT_LABEL = { 'Obligated': 'Mark disbursed', 'Disbursed': 'Mark liquidated', 'Liquidated': 'Mark submitted' };

  C.SDO_DOCS = [
    'Monthly Report of Disbursements (MRD)',
    'Report of Checks Issued (RCI)',
    'Bank Reconciliation Statement',
    'MOOE Utilization Report',
    'Report on Liquidation of Cash Advances',
    'Inventory Report (RPCI / RPCPPE)',
    'Report of Supplies and Materials Issued (RSMI)',
    'Other financial report'
  ];

  C.TASK_MODULES = ['Personnel', 'Property & Supply', 'Finance', 'General'];
  C.PRIORITIES = ['High', 'Medium', 'Low'];
  C.TASK_STATUSES = ['Open', 'Done'];

  AO.Constants = C;
})();
