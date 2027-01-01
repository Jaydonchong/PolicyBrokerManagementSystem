import { currentUser, jaydonUser, mayaUser } from './currentUser';
import { invoiceTotal } from './invoiceAmounts';
import type {
  AuditEvent,
  InsuranceRecord,
  InvoiceItem,
  PolicyChanges,
  PrototypeData,
} from './model';

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const users = [currentUser.id, jaydonUser.id, mayaUser.id];

function sampleId(number: number): string {
  let suffix = '';
  do {
    suffix = alphabet[number % 32] + suffix;
    number = Math.floor(number / 32);
  } while (number);
  return '01K00000000000000000000000'.slice(0, 26 - suffix.length) + suffix;
}

const customers = [
  ['Peninsula Cold Chain Sdn. Bhd.', '18 Jalan Pelabuhan', '42000', 'Selangor', 'Farah Aziz'],
  ['Borneo Coastal Shipping Sdn. Bhd.', '42 Jalan Pending', '93450', 'Sarawak', 'Kelvin Wong'],
  ['Langkawi Ferry Services', '7 Persiaran Putra', '07000', 'Kedah', 'Nadia Salleh'],
  ['Kencana Plant Hire Sdn. Bhd.', '11 Jalan Perindustrian', '81700', 'Johor', 'Arun Kumar'],
  ['Terra Freight Sdn. Bhd.', '26 Jalan PJU 1A', '47301', 'Selangor', 'Mei Ling'],
  ['Eastport Fisheries Sdn. Bhd.', '9 Jalan Kastam', '88400', 'Sabah', 'Rina Joseph'],
  ['Mutiara Distribution Sdn. Bhd.', '15 Jalan Sultan Ahmad Shah', '10050', 'Penang', 'Hafiz Noor'],
  ['Perdana Rentals Sdn. Bhd.', '31 Jalan Ipoh', '51200', 'Kuala Lumpur', 'Siti Aminah'],
  ['Tanjung Bulk Transport', '6 Jalan Cenderawasih', '26060', 'Pahang', 'Jason Lee'],
  ['Sungai Raya Traders', '23 Jalan Market', '93000', 'Sarawak', 'Lina Thomas'],
  ['Awan Delivery Services', '8 Jalan PJU 3', '47810', 'Selangor', 'Imran Shah'],
  ['Cahaya Tourism Sdn. Bhd.', '14 Jalan Pantai', '88000', 'Sabah', 'Grace Tan'],
] as const;

// Each row describes a policy term as of the application demo date.
const terms = [
  [
    'Coastal cargo and transit cover 2026',
    'QBE-MAR-26018',
    'Marine',
    0,
    '2026-01-12',
    '2026-01-15',
    '2027-01-14',
    'Renewable',
  ],
  [
    'Coastal vessel hull',
    'QBE-MAR-26019',
    'Marine',
    1,
    '2026-03-02',
    '2026-03-05',
    '2027-03-04',
    'Renewable',
  ],
  [
    'Passenger ferry cover',
    'QBE-MAR-26020',
    'Marine',
    2,
    '2026-05-10',
    '2026-05-12',
    '2027-05-11',
    'Non-renewable',
  ],
  [
    'Plant vehicle cover',
    'QBE-CAR-26021',
    'Car',
    3,
    '2026-07-01',
    '2026-07-02',
    '2027-01-03',
    'Renewable',
  ],
  [
    'Freight fleet cover',
    'QBE-MOT-26022',
    'Motor',
    4,
    '2026-02-10',
    '2026-02-12',
    '2027-01-10',
    'Renewable',
  ],
  [
    'Fishing vessel cover',
    'QBE-MAR-26023',
    'Marine',
    5,
    '2026-04-01',
    '2026-04-03',
    '2027-02-01',
    'Renewable',
  ],
  [
    'Distribution van cover',
    'QBE-CAR-26024',
    'Car',
    6,
    '2026-06-04',
    '2026-06-05',
    '2027-03-01',
    'Non-renewable',
  ],
  [
    'Rental vehicle cover',
    'QBE-MOT-26025',
    'Motor',
    7,
    '2026-08-01',
    '2026-08-02',
    '2027-08-01',
    'Renewable',
  ],
  [
    'Bulk cargo cover',
    'QBE-MAR-26026',
    'Marine',
    8,
    '2026-11-20',
    '2026-11-21',
    '2026-12-24',
    'Non-renewable',
  ],
  [
    'Regional cargo cover',
    'QBE-MAR-26027',
    'Marine',
    9,
    '2026-12-01',
    '2026-12-02',
    '2027-12-01',
    'Renewable',
  ],
  [
    'Delivery fleet cover',
    'QBE-CAR-26028',
    'Car',
    10,
    '2026-12-09',
    '2026-12-10',
    '2027-12-09',
    'Renewable',
  ],
  [
    'Tour coach cover',
    'QBE-MOT-26029',
    'Motor',
    11,
    '2026-12-10',
    '2026-12-20',
    '2027-12-19',
    'Renewable',
  ],
  [
    'Archived cargo cover',
    'QBE-MAR-25030',
    'Marine',
    0,
    '2025-10-01',
    '2025-10-02',
    '2026-10-01',
    'Renewable',
  ],
  [
    'Archived fleet cover',
    'QBE-CAR-25031',
    'Car',
    4,
    '2025-11-01',
    '2025-11-02',
    '2026-11-01',
    'Non-renewable',
  ],
  [
    'Cancelled ferry cover',
    'QBE-MAR-26032',
    'Marine',
    2,
    '2026-03-01',
    '2026-03-02',
    '2027-03-01',
    'Renewable',
  ],
  [
    'Cancelled rental cover',
    'QBE-MOT-26033',
    'Motor',
    7,
    '2026-05-01',
    '2026-05-02',
    '2027-05-01',
    'Non-renewable',
  ],
  [
    'Pending cargo issue',
    'QBE-MAR-26034',
    'Marine',
    1,
    '',
    '2026-12-01',
    '2027-11-30',
    'Renewable',
  ],
  [
    'Pending fleet issue',
    'QBE-CAR-26035',
    'Car',
    10,
    '',
    '2026-12-22',
    '2027-12-21',
    'Non-renewable',
  ],
  [
    'Marine annual renewal',
    'QBE-MAR-25036',
    'Marine',
    5,
    '2025-12-03',
    '2025-12-04',
    '2026-12-03',
    'Renewable',
  ],
  [
    'Motor annual renewal',
    'QBE-MOT-25037',
    'Motor',
    6,
    '2025-11-09',
    '2025-11-10',
    '2026-11-09',
    'Renewable',
  ],
  [
    'Port transit cover',
    'QBE-MAR-26038',
    'Marine',
    8,
    '2026-11-30',
    '2026-12-01',
    '2026-12-17',
    'Renewable',
  ],
  [
    'Short term motor cover',
    'QBE-MOT-26039',
    'Motor',
    11,
    '2026-11-10',
    '2026-11-11',
    '2026-12-16',
    'Non-renewable',
  ],
  [
    'Warehouse transit cover',
    'QBE-MAR-26040',
    'Marine',
    4,
    '2026-12-15',
    '2026-12-20',
    '2027-12-19',
    'Renewable',
  ],
  [
    'Seasonal delivery cover',
    'QBE-CAR-26041',
    'Car',
    10,
    '2026-09-02',
    '2026-09-03',
    '2026-12-10',
    'Non-renewable',
  ],
  [
    'Tour operator fleet cover',
    'QBE-MOT-26042',
    'Motor',
    11,
    '2026-07-01',
    '2026-07-02',
    '2027-07-01',
    'Renewable',
  ],
  [
    'Coastal equipment cover pending issue',
    'QBE-MAR-26043',
    'Marine',
    5,
    '',
    '2026-12-22',
    '2027-12-21',
    'Non-renewable',
  ],
] as const;

export function createExpandedSamples(): {
  records: InsuranceRecord[];
  auditEvents: AuditEvent[];
} {
  const records: InsuranceRecord[] = [];
  const auditEvents: AuditEvent[] = [];
  let auditNumber = 1200;
  function event(
    record: InsuranceRecord,
    date: string,
    name: AuditEvent['event'],
    details: Pick<AuditEvent, 'changes' | 'details' | 'linkedResourceId'> = {},
  ) {
    auditEvents.push({
      id: sampleId(auditNumber++),
      resourceId: record.id,
      userId: record.createdBy ?? currentUser.id,
      date: date + 'T04:00:00.000Z',
      event: name,
      ...details,
    });
  }
  function add(record: InsuranceRecord) {
    records.push(record);
    event(record, record.createdDate!, 'Created');
    return record;
  }

  for (const [index, [name, alias, reference, status]] of [
    ['Nur Aisyah', 'nuraisyah', 'EMP-101', 'Active'],
    ['Victor Lee', 'victorlee', 'EMP-102', 'Inactive'],
  ].entries()) {
    add({
      id: sampleId(1 + index),
      kind: 'users',
      name,
      alias,
      reference,
      status,
      createdDate: '2025-04-01',
      createdBy: currentUser.id,
    });
  }

  const directory = [
    ['Harbour Risk Partners', 'HarbourRisk', '12 Lebuh Pantai', '10300', 'Penang', 'Active'],
    ['East Malaysia Brokers', 'EastBrokers', '3 Jalan Satok', '93400', 'Sarawak', 'Active'],
    [
      'Metro Commercial Services',
      'MetroComm',
      '21 Jalan Raja',
      '50050',
      'Kuala Lumpur',
      'Inactive',
    ],
    ['Legacy Agency Services', 'LegacyAg', '10 Jalan Besar', '80000', 'Johor', 'Cancelled'],
  ] as const;
  const companies = directory.map(([name, reference, address, postcode, state, status], index) =>
    add({
      id: sampleId(10 + index),
      kind: 'companies',
      name,
      reference,
      address,
      postcode,
      state,
      status,
      createdDate: '2025-04-01',
      createdBy: users[index % users.length],
    }),
  );
  const suppliers = [
    ['Peninsula Marine Underwriters', 'PenMarine', 0, 'Active'],
    ['Borneo General Assurance', 'BorneoGA', 1, 'Active'],
    ['Metro Risk Insurance', 'MetroRisk', 2, 'Inactive'],
    ['Legacy Underwriting', 'LegacyUW', 3, 'Cancelled'],
  ] as const;
  const supplierRecords = suppliers.map(([name, reference, company, status], index) =>
    add({
      id: sampleId(20 + index),
      kind: 'suppliers',
      name,
      reference,
      companyId: companies[company].id,
      address: companies[company].address,
      postcode: companies[company].postcode,
      state: companies[company].state,
      status,
      createdDate: '2025-04-01',
      createdBy: users[index % users.length],
    }),
  );

  const customerRecords = customers.map(([name, address, postcode, state, contact], index) =>
    add({
      id: sampleId(100 + index),
      kind: 'customers',
      name,
      reference: 'CUST-' + String(101 + index),
      address,
      postcode,
      state,
      contacts: [
        {
          id: sampleId(100 + index) + '-contact-1',
          name: contact,
          email: contact.toLowerCase().replace(' ', '.') + '@example.com',
          contactNo: '',
          remark: '',
        },
      ],
      createdDate: '2025-04-01',
      createdBy: users[index % users.length],
    }),
  );

  const policies = terms.map(
    ([name, number, insuranceClass, customer, issued, effective, expiry, renewable], index) => {
      const isMarine = insuranceClass === 'Marine';
      const record: InsuranceRecord = {
        id: sampleId(200 + index),
        kind: 'policies',
        name,
        reference: 'POL-' + String(101 + index),
        ...(issued ? { policyNumber: number } : {}),
        insuranceClass,
        customerId: customerRecords[customer].id,
        companyId:
          index % 3 === 1
            ? companies[isMarine ? 0 : 1].id
            : isMarine
              ? '01JGFJJZ04Y9F4A38NBBM0GHA6'
              : '01JGFJJZ05NY66N8FXJE164ZNC',
        supplierId:
          index % 3 === 1
            ? supplierRecords[isMarine ? 0 : 1].id
            : isMarine
              ? '01JGFJJZ06RZ9YSDBSA2D7J31P'
              : '01JGFJJZ0750NVQWNHDY6D678B',
        createdDate:
          index >= 22 && issued
            ? new Date(Date.parse(issued + 'T00:00:00Z') - 2 * 86400000).toISOString().slice(0, 10)
            : issued || '2026-11-25',
        createdBy: users[index % users.length],
        effectiveDate: effective,
        expiryDate: expiry,
        renewable,
        ...(issued ? { issuingDate: issued } : {}),
        ...(index === 14 || index === 15 || index === 24
          ? {
              cancellationDate:
                index === 14 ? '2026-08-10' : index === 15 ? '2026-09-15' : '2026-10-12',
              cancelledBy: users[index % users.length],
              cancellationRemarks: 'Cancelled at the insured’s request.',
            }
          : {}),
      };
      add(record);
      if (record.cancellationDate) {
        event(record, record.cancellationDate, 'Cancelled', {
          details: record.cancellationRemarks,
        });
      }
      return record;
    },
  );

  function endorse(
    policy: InsuranceRecord,
    number: number,
    name: string,
    date: string,
    type: string,
    change: PolicyChanges,
  ) {
    return add({
      id: sampleId(400 + number),
      kind: 'endorsements',
      name,
      reference: 'EN-' + String(101 + number),
      policyId: policy.id,
      status: 'Effective',
      endorsementType: type,
      remarks: (
        {
          0: 'Transit cover added following the broker’s request.',
          2: 'Policy number checked against the original schedule.',
          4: 'Issuing date corrected to match the signed policy.',
          8: 'Customer confirmed the revised policy details.',
        } as Partial<Record<number, string>>
      )[number],
      change,
      createdDate: date,
      effectiveDate: date,
      createdBy: users[number % users.length],
    });
  }

  const firstEndorsement = endorse(
    policies[0],
    0,
    'Extend cargo cover to transit',
    '2026-03-10',
    'Premium',
    {
      name: { old: 'Coastal cargo cover', new: 'Coastal cargo and transit cover' },
    },
  );
  const secondEndorsement = endorse(
    policies[0],
    1,
    'Update annual cargo cover name',
    '2026-06-12',
    'Non-premium',
    {
      name: { old: 'Coastal cargo and transit cover', new: policies[0].name },
    },
  );
  const thirdEndorsement = endorse(
    policies[0],
    2,
    'Correct policy number',
    '2026-08-20',
    'Non-premium',
    {
      policyNumber: { old: 'QBE-MAR-26081', new: policies[0].policyNumber! },
    },
  );
  policies[0].description = 'Updated cargo declaration';
  event(policies[0], '2026-09-02', 'Edited', {
    changes: [
      { field: 'Description', old: 'Initial cargo declaration', new: 'Updated cargo declaration' },
    ],
  });
  event(policies[0], '2026-10-01', 'Edited', {
    changes: [{ field: 'Expiry date', old: '2027-01-31', new: policies[0].expiryDate! }],
  });
  policies[0].documents = [
    {
      id: 'sample-cargo-schedule',
      name: 'Cargo schedule.pdf',
      kind: 'Policy schedule',
      sizeBytes: 482130,
      addedAt: '2026-01-13',
      createdBy: policies[0].createdBy,
    },
  ];
  event(policies[0], '2026-01-13', 'Documents uploaded', { details: 'Cargo schedule.pdf' });
  event(policies[0], '2026-02-03', 'Documents removed', { details: 'Draft cargo schedule.pdf' });
  event(policies[0], '2026-01-20', 'Documents uploaded', { details: 'Draft cargo schedule.pdf' });
  const endorsements = [firstEndorsement, secondEndorsement, thirdEndorsement];
  for (const index of [1, 2, 3, 4, 5, 6, 7, 12, 18, 19]) {
    const number = endorsements.length;
    const issued = policies[index].issuingDate!;
    const previousDay = new Date(Date.parse(issued + 'T00:00:00Z') - 86400000)
      .toISOString()
      .slice(0, 10);
    const endorsementDate =
      index === 12 ? '2026-09-15' : index === 19 ? '2026-10-15' : '2026-12-01';
    endorsements.push(
      endorse(policies[index], number, 'Correct issuing date', endorsementDate, 'Non-premium', {
        issuingDate: { old: previousDay, new: issued },
      }),
    );
  }
  endorsements.push(
    endorse(policies[1], endorsements.length, 'Update vessel name', '2026-07-10', 'Premium', {
      name: { old: 'Coastal vessel insurance', new: policies[1].name },
    }),
  );
  endorsements.push(
    endorse(
      policies[4],
      endorsements.length,
      'Correct insured customer',
      '2026-08-15',
      'Non-premium',
      {
        customerId: { old: customerRecords[3].id, new: policies[4].customerId! },
      },
    ),
  );
  endorsements.push(
    endorse(policies[14], endorsements.length, 'Cancel ferry cover', '2026-08-10', 'Premium', {
      cancellationDate: { old: null, new: '2026-08-10' },
    }),
  );

  const renewals = new Map<number, InsuranceRecord>();
  for (const [index, effective, expiry] of [
    [18, '2026-12-04', '2027-12-03'],
    [19, '2026-11-10', '2027-11-09'],
  ] as const) {
    const parent = policies[index];
    const renewal = add({
      ...parent,
      id: sampleId(300 + index),
      reference: parent.reference + '-01',
      policyNumber: parent.policyNumber + '-R1',
      rootPolicyId: parent.id,
      createdDate: effective,
      issuingDate: effective,
      effectiveDate: effective,
      expiryDate: expiry,
    });
    renewals.set(index, renewal);
    event(parent, effective, 'Renewed', { linkedResourceId: renewal.id });
  }

  const quotes = policies.map((policy, index) => {
    const status = index % 6;
    const createdDate = '2026-12-' + String(1 + (index % 12)).padStart(2, '0');
    const securedDate = '2026-12-' + String(2 + (index % 12)).padStart(2, '0');
    return add({
      id: sampleId(600 + index),
      kind: 'quotes',
      name: policy.name + ' quotation',
      reference: 'QT-2026-' + String(101 + index),
      customerId: policy.customerId,
      companyId: policy.companyId,
      supplierId: policy.supplierId,
      insuranceClass: policy.insuranceClass,
      insured: customerRecords[terms[index][3]].name,
      createdDate,
      createdBy: users[index % users.length],
      expiryDate: status === 3 ? '2026-12-15' : '2027-01-15',
      ...(status === 1 || status === 2
        ? { securedDate, securedBy: users[(index + 1) % users.length] }
        : {}),
      ...(status === 4
        ? { cancellationDate: securedDate, cancellationRemarks: 'Client withdrew the request.' }
        : {}),
    });
  });

  function invoice(
    index: number,
    source: InsuranceRecord,
    type: InvoiceItem['type'],
    amount: number,
  ) {
    const items: InvoiceItem[] = [
      {
        id: 'sample-item-' + index,
        type,
        referenceId: source.id,
        description: source.name,
        quantity: 1,
        unitPrice: amount,
      },
    ];
    const mode = index % 6;
    if (mode === 5) {
      items[0].unitPrice = amount + 100;
      items.push({
        id: 'sample-discount-' + index,
        type: 'DISCOUNTS',
        referenceId: '',
        description: 'Commercial discount',
        quantity: 1,
        unitPrice: 0,
        discountType: index % 12 === 5 ? 'FLAT' : 'PERCENTAGE',
        discountValue: index % 12 === 5 ? 100 : 10,
      });
    }
    if (mode === 1) {
      items[0].unitPrice = amount - 100;
      items[0].modifierType = 'FLAT';
      items[0].modifierValue = 100;
    }
    if (mode === 2) {
      items[0].unitPrice = amount;
      items[0].modifierType = 'PERCENTAGE';
      items[0].modifierValue = 5;
    }
    amount = invoiceTotal(items);
    const payment = (part: number, value: number, date: string) => ({
      id: 'sample-payment-' + index + '-' + part,
      reference: 'PAY-2026-' + String(101 + index) + '-' + part,
      remarks: part === 1 ? 'Bank transfer' : 'Balance received',
      amount: value,
      paidBy:
        customerRecords.find((customer) => customer.id === source.customerId)?.name ?? 'Insured',
      createdDate: date,
      createdBy: users[index % users.length],
    });
    const record = add({
      id: sampleId(800 + index),
      kind: 'invoices',
      name: source.name + ' invoice',
      reference: 'INV-2026-' + String(101 + index),
      customerId: source.customerId,
      companyId: source.companyId,
      createdDate: '2026-12-14',
      issuingDate: '2026-12-14',
      expiryDate: mode === 3 ? '2026-12-16' : '2027-01-14',
      createdBy: users[index % users.length],
      amount,
      items,
      ...(mode !== 3 && mode !== 4 ? { description: `Premium for ${source.name}.` } : {}),
      ...(mode === 1 || mode === 5
        ? { description2: 'Commercial adjustment included in the invoice total.' }
        : mode === 0
          ? { description2: 'Balance payable under the agreed payment terms.' }
          : {}),
      ...(mode === 1 ? { payments: [payment(1, amount, '2026-12-16')] } : {}),
      ...(mode === 2
        ? { payments: [payment(1, amount / 2, '2026-12-15'), payment(2, amount / 2, '2026-12-17')] }
        : {}),
      ...(mode === 0 ? { payments: [payment(1, amount / 2, '2026-12-16')] } : {}),
      ...(mode === 4
        ? { cancellationDate: '2026-12-16', cancellationRemarks: 'Duplicate invoice.' }
        : {}),
    });
    for (const payment of record.payments ?? [])
      event(record, payment.createdDate, 'Payment created', { details: payment.reference });
    if (record.cancellationDate)
      event(record, record.cancellationDate, 'Cancelled', { details: record.cancellationRemarks });
  }

  for (let index = 0; index < policies.length; index++) {
    // Only secured quotes can be paid through an invoice.
    if (index % 6 === 2) invoice(index, quotes[index], 'QUOTE', 2400 + index * 100);
    else
      invoice(
        index,
        renewals.get(index) ?? policies[index],
        renewals.has(index) ? 'RENEWAL' : 'POLICY',
        2400 + index * 100,
      );
  }
  for (const [index, endorsement] of endorsements.slice(0, 3).entries()) {
    const policy = policies[0];
    invoice(
      30 + index,
      { ...endorsement, customerId: policy.customerId, companyId: policy.companyId },
      'ENDORSEMENT',
      300 + index * 75,
    );
  }

  const deleted: InsuranceRecord[] = [
    {
      id: sampleId(900),
      kind: 'customers',
      name: 'Duplicate Peninsula account',
      reference: 'CUST-199',
    },
    { ...policies[8], id: sampleId(901), reference: 'POL-199', policyNumber: 'QBE-MAR-26999' },
    { ...quotes[0], id: sampleId(902), reference: 'QT-2026-199' },
    {
      ...endorsements[0],
      id: sampleId(903),
      reference: 'EN-199',
      policyId: policies[8].id,
      name: 'Duplicate cargo endorsement',
    },
    {
      id: sampleId(904),
      kind: 'invoices',
      name: 'Duplicate cargo invoice',
      reference: 'INV-2026-199',
      customerId: policies[0].customerId,
      companyId: policies[0].companyId,
      createdDate: '2026-12-14',
      issuingDate: '2026-12-14',
      amount: 500,
      items: [
        {
          id: 'deleted-item',
          type: 'POLICY',
          referenceId: policies[0].id,
          description: 'Cargo premium',
          quantity: 1,
          unitPrice: 500,
        },
      ],
    },
  ];
  const deletedDate = '2026-12-16';
  for (const record of deleted) {
    const item = add({
      ...record,
      status: 'Deleted',
      deletedDate,
      deletedAt: deletedDate + 'T04:00:00.000Z',
      createdDate: record.createdDate ?? '2026-12-14',
      createdBy: currentUser.id,
    });
    event(item, deletedDate, 'Deleted');
  }

  const upcomingPolicies = [
    add({
      id: sampleId(226),
      kind: 'policies',
      name: 'Peninsula warehouse transit cover',
      reference: 'POL-127',
      policyNumber: 'QBE-MAR-26044',
      insuranceClass: 'Marine',
      customerId: customerRecords[0].id,
      companyId: companies[0].id,
      supplierId: supplierRecords[0].id,
      createdDate: '2026-12-10',
      createdBy: users[0],
      issuingDate: '2026-12-12',
      effectiveDate: '2026-12-13',
      expiryDate: '2027-12-12',
      renewable: 'Renewable',
    }),
    add({
      id: sampleId(227),
      kind: 'policies',
      name: 'Eastport regional fleet cover',
      reference: 'POL-128',
      policyNumber: 'QBE-MOT-27045',
      insuranceClass: 'Motor',
      customerId: customerRecords[5].id,
      companyId: companies[1].id,
      supplierId: supplierRecords[1].id,
      createdDate: '2026-12-10',
      createdBy: users[1],
      issuingDate: '2026-12-12',
      effectiveDate: '2026-12-13',
      expiryDate: '2027-12-12',
      renewable: 'Renewable',
    }),
  ];
  for (const [index, sample] of [
    {
      policy: upcomingPolicies[0],
      name: 'Extend warehouse transit cover',
      date: '2027-01-10',
      change: { name: { old: 'Peninsula warehouse cover', new: upcomingPolicies[0].name } },
    },
    {
      policy: upcomingPolicies[1],
      name: 'Add transit to fleet cover',
      date: '2027-01-15',
      change: { name: { old: 'Eastport fleet cover', new: 'Eastport fleet and transit cover' } },
    },
    {
      policy: upcomingPolicies[1],
      name: 'Update regional fleet details',
      date: '2027-02-01',
      change: {
        name: { old: 'Eastport fleet and transit cover', new: upcomingPolicies[1].name },
        policyNumber: { old: 'QBE-MOT-26045', new: upcomingPolicies[1].policyNumber! },
      },
    },
  ].entries()) {
    add({
      id: sampleId(450 + index),
      kind: 'endorsements',
      name: sample.name,
      reference: 'EN-' + String(151 + index),
      policyId: sample.policy.id,
      endorsementType: 'Non-premium',
      createdDate: '2026-12-' + String(14 + index),
      createdBy: users[index],
      effectiveDate: sample.date,
      change: sample.change,
    });
  }

  for (const [index, [name, createdDate, paidDate]] of [
    ['Peninsula cold storage cover', '2026-11-29', '2026-12-01'],
    ['Borneo coastal cargo cover', '2026-11-28', '2026-11-30'],
    ['Kencana equipment cover', '2026-11-14', '2026-11-16'],
    ['Terra freight cover', '2026-11-13', '2026-11-15'],
    ['Eastport marine equipment cover', '2026-10-15', '2026-10-17'],
  ].entries()) {
    const amount = 3200 + index * 400;
    const policy = add({
      id: sampleId(230 + index),
      kind: 'policies',
      name,
      reference: 'POL-' + String(129 + index),
      insuranceClass: index === 2 ? 'Car' : 'Marine',
      customerId: customerRecords[index].id,
      companyId: companies[index % 2].id,
      supplierId: supplierRecords[index % 2].id,
      createdDate,
      createdBy: users[index % users.length],
      renewable: 'Renewable',
      effectiveDate: '2026-12-22',
      expiryDate: '2027-12-21',
    });
    const paid = add({
      id: sampleId(950 + index),
      kind: 'invoices',
      name: name + ' invoice',
      reference: 'INV-2026-' + String(200 + index),
      customerId: policy.customerId,
      companyId: policy.companyId,
      createdDate,
      issuingDate: createdDate,
      createdBy: policy.createdBy,
      amount,
      items: [
        {
          id: 'sample-paid-policy-item-' + index,
          type: 'POLICY',
          referenceId: policy.id,
          description: name,
          quantity: 1,
          unitPrice: amount,
        },
      ],
      payments: [
        {
          id: 'sample-paid-policy-payment-' + index,
          reference: 'PAY-2026-' + String(200 + index),
          remarks: 'Bank transfer',
          amount,
          paidBy: customerRecords[index].name,
          createdDate: paidDate,
          createdBy: users[index % users.length],
        },
      ],
    });
    event(paid, paidDate, 'Payment created', { details: paid.payments![0].reference });
  }

  auditEvents.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return { records, auditEvents };
}

export function addExpandedSamples(data: PrototypeData): PrototypeData {
  const hasOriginalPolicy = data.records.some(
    (record) =>
      record.id === '01JGFJJZ08RJCVEQEES4536BWE' &&
      (record.policyNumber === 'MG-MAR-8104' || record.reference === 'VESSEL-014'),
  );
  if (
    (data.expandedSamplesSeeded &&
      data.policyLifecycleSamplesSeeded &&
      data.upcomingEndorsementSamplesSeeded &&
      data.paidPolicySamplesSeeded) ||
    !hasOriginalPolicy
  )
    return data;
  const expanded = createExpandedSamples();
  const existingIds = new Set(data.records.map((record) => record.id));
  const lifecycleIds = new Set(
    [222, 223, 224, 225, 622, 623, 624, 625, 822, 823, 824, 825].map(sampleId),
  );
  const upcomingIds = new Set([226, 227, 450, 451, 452].map(sampleId));
  const paidPolicyIds = new Set([230, 231, 232, 233, 234, 950, 951, 952, 953, 954].map(sampleId));
  const additions = expanded.records.filter(
    (record) =>
      !existingIds.has(record.id) &&
      (!data.expandedSamplesSeeded ||
        (!data.policyLifecycleSamplesSeeded && lifecycleIds.has(record.id)) ||
        (!data.upcomingEndorsementSamplesSeeded && upcomingIds.has(record.id)) ||
        (!data.paidPolicySamplesSeeded && paidPolicyIds.has(record.id))),
  );
  const addedIds = new Set(additions.map((record) => record.id));
  return {
    ...data,
    expandedSamplesSeeded: true,
    policyLifecycleSamplesSeeded: true,
    upcomingEndorsementSamplesSeeded: true,
    paidPolicySamplesSeeded: true,
    records: [...data.records, ...additions],
    auditEvents: [
      ...expanded.auditEvents.filter((event) => addedIds.has(event.resourceId)),
      ...(data.auditEvents ?? []),
    ],
  };
}
