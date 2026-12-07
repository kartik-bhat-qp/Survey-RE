import {
  CREATE_PROJECT_STORAGE_KEY,
  DEV_ROLE_STORAGE_KEY,
} from '@field-ranger/constants/appConstants';
import { AGENT_AVATAR_COLOR } from '@field-ranger/lib/agentDisplay';
import type {
  Agent,
  AgentActivity,
  AgentOrgRole,
  AuditConfig,
  Contact,
  CreateProjectWizardDraft,
  Dispute,
  DisputeStatus,
  FieldAgentResponse,
  FieldingStatus,
  FieldRangerMockState,
  Location,
  LocationInput,
  NewAgentInput,
  Project,
  ProjectAgentFielding,
  ProjectStatus,
  QcCheck,
  QcConfig,
  QcStage,
  QcVerdict,
  QuotaSet,
  ReviewQueueItem,
  RejectionReason,
  User,
  UserRole,
  WizardContactDraft,
} from '@field-ranger/types/models';
import {
  ensureContactsOnDefaultList,
  getDefaultContactListMeta,
} from '@listenai-contacts/api';
import { MOCK_SURVEYS } from './mock-surveys';

export { MOCK_SURVEYS, SURVEY_FOLDERS } from './mock-surveys';

const NOW = new Date('2026-11-26T10:30:00.000Z');

function isoDaysAgo(days: number, hours = 0): string {
  const d = new Date(NOW.getTime());
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(d.getUTCHours() - hours);
  return d.toISOString();
}

const PUNE_LOCATIONS: Location[] = [
  {
    id: 'loc-1',
    name: 'Pune Camp Market',
    latitude: 18.5123,
    longitude: 73.8765,
    radiusKm: 0.5,
    address: 'MG Road, Camp, Pune',
    note: 'Busy intercept point near Metro cinema',
    isArchived: false,
  },
  {
    id: 'loc-2',
    name: 'Shaniwar Wada',
    latitude: 18.5196,
    longitude: 73.8553,
    radiusKm: 0.3,
    address: 'Shaniwar Peth, Pune',
    note: 'Heritage site visitor intercepts',
    isArchived: false,
  },
  {
    id: 'loc-3',
    name: 'Kothrud Gaothan',
    latitude: 18.5074,
    longitude: 73.8077,
    radiusKm: 0.75,
    address: 'Kothrud, Pune',
    note: 'Residential ward coverage',
    isArchived: false,
  },
  {
    id: 'loc-4',
    name: 'Hinjawadi Phase 1',
    latitude: 18.5912,
    longitude: 73.7389,
    radiusKm: 1.2,
    address: 'Rajiv Gandhi Infotech Park, Hinjawadi',
    note: 'IT park lunch-hour surveys',
    isArchived: false,
  },
  {
    id: 'loc-5',
    name: 'Deccan Gymkhana',
    latitude: 18.5155,
    longitude: 73.8421,
    radiusKm: 0.4,
    address: 'JM Road, Deccan, Pune',
    note: 'Archived pilot zone',
    isArchived: true,
  },
];

const AGENTS: Agent[] = [
  {
    id: 'agt-1',
    name: 'Rohan Deshmukh',
    email: 'rohan.deshmukh@maharashtraresearch.in',
    phone: '+91 98230 44102',
    roles: ['FIELD_AGENT'],
    status: 'ACTIVE',
    lastActiveAt: isoDaysAgo(0, 2),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(120),
    organization: 'Maharashtra Field Research',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-2', 'prj-3', 'prj-5'],
    device: {
      model: 'Samsung Galaxy A54',
      platform: 'Android',
      osVersion: '14',
      appVersion: '2.8.1',
      lastSignInAt: isoDaysAgo(0, 2),
      syncedResponses: 284,
    },
  },
  {
    id: 'agt-2',
    name: 'Priya Kulkarni',
    email: 'priya.kulkarni@maharashtraresearch.in',
    phone: '+91 98901 22334',
    roles: ['FIELD_AGENT', 'QC_REVIEWER'],
    status: 'ACTIVE',
    lastActiveAt: isoDaysAgo(0, 5),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(200),
    organization: 'Maharashtra Field Research',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-2', 'prj-3', 'prj-4'],
    device: {
      model: 'iPhone 14',
      platform: 'iOS',
      osVersion: '18.1',
      appVersion: '2.8.1',
      lastSignInAt: isoDaysAgo(0, 5),
      syncedResponses: 412,
    },
  },
  {
    id: 'agt-3',
    name: 'Amit Patil',
    email: 'amit.patil@puneinsights.co',
    phone: '+91 97644 88901',
    roles: ['FIELD_AGENT'],
    status: 'ACTIVE',
    lastActiveAt: isoDaysAgo(1, 3),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(90),
    organization: 'Pune Insight Collectors',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-2', 'prj-5'],
  },
  {
    id: 'agt-4',
    name: 'Sneha Joshi',
    email: 'sneha.joshi@puneinsight.co',
    phone: '+91 99220 55678',
    roles: ['QC_REVIEWER'],
    status: 'ACTIVE',
    lastActiveAt: isoDaysAgo(0, 8),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(150),
    organization: 'Pune Insight Collectors',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-3', 'prj-4'],
  },
  {
    id: 'agt-5',
    name: 'Vikram Bhonsle',
    email: 'vikram.bhonsle@westernfields.in',
    phone: '+91 98222 11009',
    roles: ['FIELD_AGENT'],
    status: 'INVITED',
    lastActiveAt: null,
    inviteStatus: 'SENT',
    joinedAt: null,
    organization: 'Western Fields Agency',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-1'],
  },
  {
    id: 'agt-6',
    name: 'Anita Gaikwad',
    email: 'anita.gaikwad@westernfields.in',
    phone: '+91 98507 33221',
    roles: ['FIELD_AGENT'],
    status: 'INVITED',
    lastActiveAt: null,
    inviteStatus: 'FAILED',
    joinedAt: null,
    organization: 'Western Fields Agency',
    color: AGENT_AVATAR_COLOR,
    projectIds: [],
  },
  {
    id: 'agt-7',
    name: 'Nikhil Sontakke',
    email: 'nikhil.sontakke@maharashtraresearch.in',
    phone: '+91 98888 77665',
    roles: ['FIELD_AGENT'],
    status: 'DEACTIVATED',
    lastActiveAt: isoDaysAgo(45),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(300),
    organization: 'Maharashtra Field Research',
    color: AGENT_AVATAR_COLOR,
    projectIds: [],
  },
  {
    id: 'agt-8',
    name: 'Kavita More',
    email: 'kavita.more@decannsurveys.in',
    phone: '+91 98190 44556',
    roles: ['QC_REVIEWER'],
    status: 'ACTIVE',
    lastActiveAt: isoDaysAgo(0, 12),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(80),
    organization: 'Deccan Survey Partners',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-3'],
  },
  {
    id: 'agt-9',
    name: 'Siddharth Nair',
    email: 'siddharth.nair@puneinsight.co',
    phone: '+91 97652 33440',
    roles: ['FIELD_AGENT'],
    status: 'ACTIVE',
    lastActiveAt: isoDaysAgo(0, 1),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(60),
    organization: 'Pune Insight Collectors',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-2', 'prj-3', 'prj-4'],
  },
  {
    id: 'agt-10',
    name: 'Meera Iyer',
    email: 'meera.iyer@decannsurveys.in',
    phone: '+91 98231 66789',
    roles: ['FIELD_AGENT'],
    status: 'INVITED',
    lastActiveAt: null,
    inviteStatus: 'NOT_SENT',
    joinedAt: null,
    organization: 'Deccan Survey Partners',
    color: AGENT_AVATAR_COLOR,
    projectIds: [],
  },
  {
    id: 'agt-11',
    name: 'Ganesh Waghmare',
    email: 'ganesh.waghmare@westernfields.in',
    phone: '+91 98987 11223',
    roles: ['FIELD_AGENT'],
    status: 'ACTIVE',
    lastActiveAt: isoDaysAgo(2),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(30),
    organization: 'Western Fields Agency',
    color: AGENT_AVATAR_COLOR,
    projectIds: ['prj-2', 'prj-4', 'prj-5'],
  },
  {
    id: 'agt-12',
    name: 'Pooja Chavan',
    email: 'pooja.chavan@maharashtraresearch.in',
    phone: '+91 98765 99887',
    roles: ['QC_REVIEWER', 'FIELD_AGENT'],
    status: 'DEACTIVATED',
    lastActiveAt: isoDaysAgo(90),
    inviteStatus: 'SENT',
    joinedAt: isoDaysAgo(400),
    organization: 'Maharashtra Field Research',
    color: AGENT_AVATAR_COLOR,
    projectIds: [],
  },
  {
    id: 'agt-13',
    name: 'Rutuja Shinde',
    email: 'rutuja.shinde@decannsurveys.in',
    phone: '+91 98870 22110',
    roles: ['QC_REVIEWER'],
    status: 'INVITED',
    lastActiveAt: null,
    inviteStatus: 'SENT',
    joinedAt: null,
    organization: 'Deccan Survey Partners',
    color: AGENT_AVATAR_COLOR,
    projectIds: [],
  },
]

const defaultAudit = {
  enabled: true,
  recordAudio: true,
  capturePicture: true,
  captureLocation: true,
  capturePoint: 'SURVEY_START_AND_END' as const,
  pictureCapturePoint: 'SURVEY_START_AND_END' as const,
  locationCapturePoint: 'SURVEY_START' as const,
  audioStartQuestionId: null as string | null,
  audioDurationSeconds: 900,
};

const defaultQc = {
  enabled: true,
  autonomy: 'AUTOPILOT' as const,
  escalationThreshold: 80,
  speedingEnabled: true,
  speedingBelowPercent: 40,
  aiAnswerReviewEnabled: true,
  locationFlagEnabled: true,
  questionproSignalsEnabled: true,
  spotCheckPercent: 0,
  callbackEnabled: true,
  agencyName: 'QA Test Research',
  demoPhoneNumber: '+919876543210',
  phoneQuestionMode: 'AUTO' as const,
  emailQuestionMode: 'AUTO' as const,
  ringSeconds: 30,
  maxCallSeconds: 180,
  reaskQuestionCount: 2,
  screeningRules: [] as { id: string; label: string }[],
};

const PROJECTS: Project[] = [
  {
    id: 'prj-1',
    name: 'Pune Civic Pulse Survey',
    description: 'Door-to-door satisfaction study across central Pune wards before the municipal budget cycle.',
    studyType: 'SINGLE',
    collectionMode: 'ASSIGNED',
    status: 'DRAFT',
    questionproSurveyId: null,
    questionproSurveyName: null,
    startDate: '2026-12-01',
    endDate: '2027-01-15',
    createdAt: isoDaysAgo(3),
    updatedAt: isoDaysAgo(1),
    lastSyncedAt: null,
    respondentCount: 0,
    agentCount: 2,
    completedSubmissionCount: 0,
    agentIds: ['agt-5', 'agt-6'],
    qcReviewerIds: [],
    locationIds: ['loc-1', 'loc-2'],
    agentLocationMap: {
      'agt-5': ['loc-1'],
      'agt-6': ['loc-2'],
    },
    auditConfig: defaultAudit,
    qcConfig: { ...defaultQc, enabled: false },
    wizardStep: 4,
  },
  {
    id: 'prj-2',
    name: 'Camp Area Intercept Study',
    description: 'Open intercept interviews with shoppers near Pune Camp on weekday evenings.',
    studyType: 'SINGLE',
    collectionMode: 'OPEN',
    status: 'ACTIVE',
    questionproSurveyId: 'qp-srv-8842',
    questionproSurveyName: 'Camp Retail Intercept — Nov 2026',
    startDate: '2026-10-15',
    endDate: '2026-12-20',
    createdAt: isoDaysAgo(45),
    updatedAt: isoDaysAgo(0, 3),
    lastSyncedAt: isoDaysAgo(0, 1),
    respondentCount: 0,
    agentCount: 5,
    completedSubmissionCount: 186,
    agentIds: ['agt-1', 'agt-3', 'agt-11', 'agt-2', 'agt-9'],
    qcReviewerIds: ['agt-4'],
    locationIds: ['loc-1', 'loc-2'],
    agentLocationMap: {
      'agt-1': ['loc-1'],
      'agt-3': ['loc-1'],
      'agt-11': ['loc-1'],
      'agt-2': ['loc-2'],
      'agt-9': [],
    },
    auditConfig: defaultAudit,
    qcConfig: defaultQc,
  },
  {
    id: 'prj-3',
    name: 'Kothrud Household Energy Audit',
    description:
      'Assigned household visits in Kothrud and Erandwane to track appliance usage and monthly electricity spend.',
    studyType: 'SINGLE',
    collectionMode: 'ASSIGNED',
    status: 'ACTIVE',
    questionproSurveyId: 'qp-srv-7721',
    questionproSurveyName: 'Kothrud Energy Audit 2026',
    startDate: '2026-09-01',
    endDate: '2026-11-30',
    createdAt: isoDaysAgo(90),
    updatedAt: isoDaysAgo(0, 6),
    lastSyncedAt: isoDaysAgo(0, 4),
    respondentCount: 40,
    agentCount: 4,
    completedSubmissionCount: 312,
    agentIds: ['agt-1', 'agt-2', 'agt-9', 'agt-8'],
    qcReviewerIds: ['agt-4', 'agt-8'],
    locationIds: ['loc-3'],
    agentLocationMap: {
      'agt-1': ['loc-3'],
      'agt-2': ['loc-3'],
      'agt-9': ['loc-3'],
      'agt-8': [],
    },
    auditConfig: defaultAudit,
    qcConfig: { ...defaultQc, autonomy: 'SHADOW' },
  },
  {
    id: 'prj-4',
    name: 'Wakad Retail Experience Q2',
    description: 'Paused longitudinal retail diary paused after staffing changes in Wakad high street stores.',
    studyType: 'SINGLE',
    collectionMode: 'ASSIGNED',
    status: 'PAUSED',
    questionproSurveyId: 'qp-srv-6610',
    questionproSurveyName: 'Wakad Retail Tracker Q2',
    startDate: '2026-07-01',
    endDate: '2026-10-31',
    createdAt: isoDaysAgo(150),
    updatedAt: isoDaysAgo(14),
    lastSyncedAt: isoDaysAgo(14),
    respondentCount: 28,
    agentCount: 3,
    completedSubmissionCount: 98,
    agentIds: ['agt-2', 'agt-9', 'agt-11'],
    qcReviewerIds: ['agt-4'],
    locationIds: ['loc-4'],
    agentLocationMap: {
      'agt-2': ['loc-4'],
      'agt-9': ['loc-4'],
      'agt-11': [],
    },
    auditConfig: { ...defaultAudit, recordAudio: false },
    qcConfig: defaultQc,
  },
  {
    id: 'prj-5',
    name: 'Hadapsar Traffic Perception 2025',
    description: 'Completed open intercept study on Hadapsar–Magarpatta junction commute perceptions.',
    studyType: 'SINGLE',
    collectionMode: 'OPEN',
    status: 'COMPLETED',
    questionproSurveyId: 'qp-srv-5520',
    questionproSurveyName: 'Hadapsar Commute Perceptions',
    startDate: '2025-08-01',
    endDate: '2025-10-15',
    createdAt: isoDaysAgo(400),
    updatedAt: isoDaysAgo(60),
    lastSyncedAt: isoDaysAgo(60),
    respondentCount: 0,
    agentCount: 2,
    completedSubmissionCount: 420,
    agentIds: ['agt-1', 'agt-3'],
    qcReviewerIds: [],
    locationIds: ['loc-2'],
    agentLocationMap: {
      'agt-1': ['loc-2'],
      'agt-3': ['loc-2'],
    },
    auditConfig: defaultAudit,
    qcConfig: defaultQc,
  },
  {
    id: 'prj-6',
    name: 'Baner Startup Ecosystem Snapshot',
    description: 'Draft open survey for founders and co-working members in Baner–Balewadi.',
    studyType: 'SINGLE',
    collectionMode: 'OPEN',
    status: 'DRAFT',
    questionproSurveyId: 'qp-srv-draft-991',
    questionproSurveyName: 'Baner Startup Snapshot (draft link)',
    startDate: null,
    endDate: null,
    createdAt: isoDaysAgo(2),
    updatedAt: isoDaysAgo(0, 10),
    lastSyncedAt: null,
    respondentCount: 0,
    agentCount: 0,
    completedSubmissionCount: 0,
    agentIds: [],
    qcReviewerIds: [],
    locationIds: [],
    agentLocationMap: {},
    auditConfig: { ...defaultAudit, enabled: false },
    qcConfig: { ...defaultQc, enabled: false },
    wizardStep: 2,
  },
];

const CONTACT_FIRST = [
  'Aarav',
  'Isha',
  'Vihaan',
  'Ananya',
  'Reyansh',
  'Diya',
  'Arjun',
  'Myra',
  'Kabir',
  'Saanvi',
  'Advait',
  'Kiara',
  'Rohan',
  'Nisha',
  'Dev',
  'Pallavi',
  'Yash',
  'Shruti',
  'Harsh',
  'Tanvi',
];
const CONTACT_LAST = [
  'Patil',
  'Kulkarni',
  'Jadhav',
  'Shinde',
  'More',
  'Pawar',
  'Gaikwad',
  'Bhosale',
  'Thorat',
  'Salunkhe',
  'Chavan',
  'Desai',
  'Gadgil',
  'Sane',
  'Kadam',
  'Bhandari',
  'Sathe',
  'Joshi',
  'Nimbalkar',
  'Rajput',
];

function buildContacts(): Contact[] {
  const contacts: Contact[] = [];
  const assignedProjectIds = ['prj-1', 'prj-3', 'prj-4'];
  const agentPool = ['agt-1', 'agt-2', 'agt-9', 'agt-11', 'agt-5'];

  for (let i = 0; i < 40; i++) {
    const projectId = assignedProjectIds[i % assignedProjectIds.length];
    const first = CONTACT_FIRST[i % CONTACT_FIRST.length];
    const last = CONTACT_LAST[(i + 3) % CONTACT_LAST.length];
    // Field Ranger rule: project contacts must always be assigned to a Field Agent.
    const assigned = agentPool[i % agentPool.length];
    const status =
      i % 5 === 0 ? 'COMPLETED' : i % 9 === 0 ? 'IN_PROGRESS' : 'NOT_STARTED';

    contacts.push({
      id: `cnt-${i + 1}`,
      projectId,
      name: `${first} ${last}`,
      phone: `+91 98${String(200 + i).padStart(3, '0')} ${String(10000 + i * 37).slice(0, 5)}`,
      email: i % 4 === 0 ? null : `${first.toLowerCase()}.${last.toLowerCase()}@example.in`,
      assignedAgentId: assigned,
      waveName: i % 6 === 0 ? 'Wave 1' : null,
      status,
      lastActivityAt: status === 'NOT_STARTED' ? null : isoDaysAgo(i % 12, i % 8),
    });
  }
  return contacts;
}

/** Quality Control starts empty — responses appear after collection/sync in the product. */
function buildReviewItems(): ReviewQueueItem[] {
  return [];
}

const QC_STAGES: QcStage[] = [
  'QUEUED',
  'CHECKING',
  'CLEARED',
  'FLAGGED',
  'CALLING',
  'CALL_DONE',
  'CALL_FAILED',
  'VERDICT_READY',
  'DECIDED',
  'ERROR',
  'DECIDED',
  'FLAGGED',
  'CHECKING',
  'CLEARED',
  'QUEUED',
];

function buildQcChecks(): QcCheck[] {
  return QC_STAGES.map((stage, index) => {
    const agent = AGENTS[(index + 2) % AGENTS.length];
    const contact = buildContacts()[(index + 5) % 40];
  const flagged = stage === 'FLAGGED' || stage === 'CALLING' || stage === 'VERDICT_READY';

    return {
      id: `qc-${index + 1}`,
      projectId: index % 2 === 0 ? 'prj-2' : 'prj-3',
      responseId: `QP-QC-${4400 + index}`,
      respondentName: contact.name,
      agentId: agent.id,
      agentName: agent.name,
      stage,
      flags:
        flagged
          ? [
              {
                key: 'speeding',
                label: 'Completed too fast',
                severity: index % 3 === 0 ? 'HIGH' : 'MEDIUM',
                evidence: 'Interview finished in 3m 12s; expected ~12m.',
                source: 'RULE',
              },
            ]
          : [],
      verdict:
        stage === 'DECIDED' ? (index % 2 === 0 ? 'APPROVE' : 'REJECT') : null,
      confidence: stage === 'VERDICT_READY' || stage === 'DECIDED' ? 72 + (index % 20) : null,
      decision:
        stage === 'DECIDED'
          ? index % 3 === 0
            ? 'HUMAN_APPLIED'
            : 'AUTO_APPLIED'
          : stage === 'VERDICT_READY'
            ? 'PENDING_HUMAN'
            : null,
      updatedAt: isoDaysAgo(index % 5, index % 4),
    };
  });
}

const DISPUTES: Dispute[] = [
  {
    id: 'dsp-1',
    projectId: 'prj-3',
    assignmentId: 'asg-1021',
    responseId: 'QP-88421',
    respondentName: 'Arjun Pawar',
    agentId: 'agt-1',
    agentName: 'Rohan Deshmukh',
    agentNote:
      'The respondent was at work and asked me to come back later; GPS drifted when I stepped outside the gate.',
    rejectionReason: 'GPS_OUTSIDE_AREA',
    rejectionNote: 'Interview location was outside the assigned Kothrud zone.',
    status: 'OPEN',
    managerReply: null,
    createdAt: isoDaysAgo(2),
  },
  {
    id: 'dsp-2',
    projectId: 'prj-3',
    assignmentId: 'asg-1024',
    responseId: 'QP-88424',
    respondentName: 'Diya More',
    agentId: 'agt-9',
    agentName: 'Siddharth Nair',
    agentNote: 'Audio clip includes street noise but the full interview is present.',
    rejectionReason: 'AUDIO_INVALID',
    rejectionNote: 'Audio did not sound like a complete household interview.',
    status: 'OPEN',
    managerReply: null,
    createdAt: isoDaysAgo(1, 4),
  },
  {
    id: 'dsp-3',
    projectId: 'prj-4',
    assignmentId: 'asg-2040',
    responseId: 'QP-66104',
    respondentName: 'Kabir Salunkhe',
    agentId: 'agt-11',
    agentName: 'Ganesh Waghmare',
    agentNote: 'This contact is on my assigned list from the Wakad store manager.',
    rejectionReason: 'NOT_ASSIGNED_CONTACT',
    rejectionNote: 'Respondent was not on the project contact roster.',
    status: 'OPEN',
    managerReply: null,
    createdAt: isoDaysAgo(3),
  },
];

const QUOTAS: QuotaSet = {
  fetchedAt: isoDaysAgo(0, 2),
  quotas: [
    {
      id: 'quota-1',
      name: 'Female head of household — Kothrud',
      quotaType: 'QUESTION',
      target: 120,
      completed: 84,
      percentage: 70,
      options: [
        { label: 'Age 25–34', target: 40, completed: 31 },
        { label: 'Age 35–44', target: 45, completed: 30 },
        { label: 'Age 45–54', target: 35, completed: 23 },
      ],
    },
  ],
};

const FIELD_AGENT_RESPONSES: FieldAgentResponse[] = [
  {
    id: 'far-1',
    projectId: 'prj-3',
    assignmentId: 'asg-1020',
    respondentName: 'Vihaan Shinde',
    collectedAt: isoDaysAgo(1),
    status: 'APPROVED',
    rejectionReason: null,
    disputeStatus: 'NONE',
  },
  {
    id: 'far-2',
    projectId: 'prj-3',
    assignmentId: 'asg-1021',
    respondentName: 'Arjun Pawar',
    collectedAt: isoDaysAgo(3),
    status: 'REJECTED',
    rejectionReason: 'GPS_OUTSIDE_AREA',
    disputeStatus: 'DISPUTED',
  },
  {
    id: 'far-3',
    projectId: 'prj-2',
    assignmentId: 'asg-3001',
    respondentName: 'Intercept respondent #118',
    collectedAt: isoDaysAgo(0, 6),
    status: 'UNVERIFIED',
    rejectionReason: null,
    disputeStatus: 'NONE',
  },
  {
    id: 'far-4',
    projectId: 'prj-2',
    assignmentId: 'asg-3002',
    respondentName: 'Shopper interview #122',
    collectedAt: isoDaysAgo(2),
    status: 'APPROVED',
    rejectionReason: null,
    disputeStatus: 'NONE',
  },
  {
    id: 'far-5',
    projectId: 'prj-3',
    assignmentId: 'asg-1025',
    respondentName: 'Kavita Desai',
    collectedAt: isoDaysAgo(4),
    status: 'REJECTED',
    rejectionReason: 'TOO_FAST',
    disputeStatus: 'NONE',
  },
  {
    id: 'far-6',
    projectId: 'prj-5',
    assignmentId: 'asg-5001',
    respondentName: 'Commuter intercept #44',
    collectedAt: isoDaysAgo(5),
    status: 'APPROVED',
    rejectionReason: null,
    disputeStatus: 'NONE',
  },
  {
    id: 'far-7',
    projectId: 'prj-3',
    assignmentId: 'asg-1026',
    respondentName: 'Suresh Kadam',
    collectedAt: isoDaysAgo(0, 10),
    status: 'UNVERIFIED',
    rejectionReason: null,
    disputeStatus: 'NONE',
  },
];

const FIELDING: ProjectAgentFielding[] = [
  {
    projectId: 'prj-2',
    agentId: 'agt-1',
    activeLocationId: 'loc-1',
    status: 'COLLECTING',
    connectivity: 'ONLINE',
    geofence: 'IN',
    surveyReady: true,
    lastSeenAt: isoDaysAgo(0, 0),
    lastSyncAt: isoDaysAgo(0, 1),
    checkedInAt: isoDaysAgo(0, 3),
    checkedOutAt: null,
    responsesToday: 12,
    responsesInGeofence: 11,
    responsesOutGeofence: 1,
  },
  {
    projectId: 'prj-2',
    agentId: 'agt-3',
    activeLocationId: 'loc-1',
    status: 'CHECKED_IN',
    connectivity: 'ONLINE',
    geofence: 'IN',
    surveyReady: true,
    lastSeenAt: isoDaysAgo(0, 0),
    lastSyncAt: isoDaysAgo(0, 2),
    checkedInAt: isoDaysAgo(0, 2),
    checkedOutAt: null,
    responsesToday: 4,
    responsesInGeofence: 4,
    responsesOutGeofence: 0,
  },
  {
    projectId: 'prj-2',
    agentId: 'agt-11',
    activeLocationId: null,
    status: 'NOT_CHECKED_IN',
    connectivity: 'OFFLINE',
    geofence: 'UNKNOWN',
    surveyReady: false,
    lastSeenAt: isoDaysAgo(0, 6),
    lastSyncAt: isoDaysAgo(1),
    checkedInAt: null,
    checkedOutAt: null,
    responsesToday: 0,
    responsesInGeofence: 0,
    responsesOutGeofence: 0,
  },
  {
    projectId: 'prj-2',
    agentId: 'agt-2',
    activeLocationId: 'loc-2',
    status: 'COLLECTING',
    connectivity: 'ONLINE',
    geofence: 'OUT',
    surveyReady: true,
    lastSeenAt: isoDaysAgo(0, 0),
    lastSyncAt: isoDaysAgo(0, 1),
    checkedInAt: isoDaysAgo(0, 4),
    checkedOutAt: null,
    responsesToday: 7,
    responsesInGeofence: 3,
    responsesOutGeofence: 4,
  },
  {
    projectId: 'prj-2',
    agentId: 'agt-9',
    activeLocationId: null,
    status: 'NOT_CHECKED_IN',
    connectivity: 'OFFLINE',
    geofence: 'UNKNOWN',
    surveyReady: true,
    lastSeenAt: isoDaysAgo(0, 8),
    lastSyncAt: isoDaysAgo(2),
    checkedInAt: null,
    checkedOutAt: null,
    responsesToday: 0,
    responsesInGeofence: 0,
    responsesOutGeofence: 0,
  },
  {
    projectId: 'prj-3',
    agentId: 'agt-1',
    activeLocationId: 'loc-3',
    status: 'COLLECTING',
    connectivity: 'ONLINE',
    geofence: 'IN',
    surveyReady: true,
    lastSeenAt: isoDaysAgo(0, 1),
    lastSyncAt: isoDaysAgo(0, 2),
    checkedInAt: isoDaysAgo(0, 5),
    checkedOutAt: null,
    responsesToday: 9,
    responsesInGeofence: 8,
    responsesOutGeofence: 1,
  },
  {
    projectId: 'prj-3',
    agentId: 'agt-2',
    activeLocationId: 'loc-3',
    status: 'CHECKED_IN',
    connectivity: 'OFFLINE',
    geofence: 'IN',
    surveyReady: true,
    lastSeenAt: isoDaysAgo(0, 3),
    lastSyncAt: isoDaysAgo(0, 4),
    checkedInAt: isoDaysAgo(0, 4),
    checkedOutAt: null,
    responsesToday: 2,
    responsesInGeofence: 2,
    responsesOutGeofence: 0,
  },
  {
    projectId: 'prj-3',
    agentId: 'agt-9',
    activeLocationId: null,
    status: 'NOT_CHECKED_IN',
    connectivity: 'OFFLINE',
    geofence: 'UNKNOWN',
    surveyReady: false,
    lastSeenAt: isoDaysAgo(1),
    lastSyncAt: isoDaysAgo(1),
    checkedInAt: null,
    checkedOutAt: null,
    responsesToday: 0,
    responsesInGeofence: 0,
    responsesOutGeofence: 0,
  },
  {
    projectId: 'prj-3',
    agentId: 'agt-8',
    activeLocationId: null,
    status: 'NOT_CHECKED_IN',
    connectivity: 'ONLINE',
    geofence: 'UNKNOWN',
    surveyReady: true,
    lastSeenAt: isoDaysAgo(0, 1),
    lastSyncAt: isoDaysAgo(0, 5),
    checkedInAt: null,
    checkedOutAt: null,
    responsesToday: 0,
    responsesInGeofence: 0,
    responsesOutGeofence: 0,
  },
];

function pushActivity(
  map: Record<string, AgentActivity[]>,
  agentId: string,
  activity: Omit<AgentActivity, 'id'>,
): void {
  const entry: AgentActivity = {
    id: `act-${agentId}-${map[agentId]?.length ?? 0}-${Date.now()}`,
    ...activity,
  };
  map[agentId] = [entry, ...(map[agentId] ?? [])];
}

function buildAgentActivities(agents: Agent[]): Record<string, AgentActivity[]> {
  const map: Record<string, AgentActivity[]> = {};
  agents.forEach((agent, index) => {
    map[agent.id] = [];
    if (agent.inviteStatus === 'SENT' || agent.status === 'INVITED') {
      pushActivity(map, agent.id, {
        type: 'INVITE_SENT',
        label: 'Invitation sent',
        occurredAt: isoDaysAgo(30 + index),
      });
    }
    if (agent.joinedAt) {
      pushActivity(map, agent.id, {
        type: 'JOINED',
        label: 'Joined the organisation',
        occurredAt: agent.joinedAt,
      });
    }
    if (agent.status === 'DEACTIVATED') {
      pushActivity(map, agent.id, {
        type: 'DEACTIVATED',
        label: 'Account deactivated',
        occurredAt: isoDaysAgo(10 + index),
      });
    }
    if (agent.device?.syncedResponses) {
      pushActivity(map, agent.id, {
        type: 'RESPONSES_SYNCED',
        label: `${agent.device.syncedResponses} responses synced`,
        occurredAt: agent.lastActiveAt ?? isoDaysAgo(1),
      });
    }
  });
  return map;
}

function nextAgentId(agents: Agent[]): string {
  const nums = agents
    .map((a) => /^agt-(\d+)$/.exec(a.id)?.[1])
    .filter((n): n is string => Boolean(n))
    .map((n) => Number(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `agt-${next}`;
}

function nextLocationId(locations: Location[]): string {
  const nums = locations
    .map((l) => /^loc-(\d+)$/.exec(l.id)?.[1])
    .filter((n): n is string => Boolean(n))
    .map((n) => Number(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `loc-${next}`;
}

function userForRole(role: UserRole): User {
  const profiles: Record<UserRole, User> = {
    MANAGER: {
      id: 1,
      name: 'Kartik Menon',
      email: 'kartik.menon@maharashtraresearch.in',
      isAdmin: true,
      role: 'MANAGER',
    },
    QC_REVIEWER: {
      id: 2,
      name: 'Sneha Joshi',
      email: 'sneha.joshi@puneinsight.co',
      isAdmin: false,
      role: 'QC_REVIEWER',
    },
    FIELD_AGENT: {
      id: 3,
      name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@maharashtraresearch.in',
      isAdmin: false,
      role: 'FIELD_AGENT',
    },
  };
  return profiles[role];
}

function readDevRole(): UserRole {
  if (typeof window === 'undefined') return 'MANAGER';
  const stored = window.localStorage.getItem(DEV_ROLE_STORAGE_KEY);
  if (stored === 'QC_REVIEWER' || stored === 'FIELD_AGENT' || stored === 'MANAGER') {
    return stored;
  }
  return 'MANAGER';
}

export function setDevRole(role: UserRole): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DEV_ROLE_STORAGE_KEY, role);
  mutate((draft) => {
    draft.currentUser = userForRole(role);
  });
}

export function getDevRole(): UserRole {
  return readDevRole();
}

function buildInitialState(): FieldRangerMockState {
  return {
    currentUser: userForRole(readDevRole()),
    projects: PROJECTS,
    agents: AGENTS,
    agentActivities: buildAgentActivities(AGENTS),
    contacts: buildContacts(),
    locations: PUNE_LOCATIONS,
    reviewItems: buildReviewItems(),
    qcChecks: buildQcChecks(),
    disputes: DISPUTES,
    quotas: QUOTAS,
    fieldAgentResponses: FIELD_AGENT_RESPONSES,
    fielding: FIELDING.map((row) => ({ ...row })),
  };
}

function emptyFielding(projectId: string, agentId: string): ProjectAgentFielding {
  return {
    projectId,
    agentId,
    activeLocationId: null,
    status: 'NOT_CHECKED_IN',
    connectivity: 'OFFLINE',
    geofence: 'UNKNOWN',
    surveyReady: false,
    lastSeenAt: null,
    lastSyncAt: null,
    checkedInAt: null,
    checkedOutAt: null,
    responsesToday: 0,
    responsesInGeofence: 0,
    responsesOutGeofence: 0,
  };
}

function ensureFieldingRow(
  draft: FieldRangerMockState,
  projectId: string,
  agentId: string,
): ProjectAgentFielding {
  let row = draft.fielding.find((f) => f.projectId === projectId && f.agentId === agentId);
  if (!row) {
    row = emptyFielding(projectId, agentId);
    draft.fielding.push(row);
  }
  return row;
}

let state: FieldRangerMockState = buildInitialState();
const listeners = new Set<() => void>();

export function getState(): FieldRangerMockState {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function mutate(recipe: (draft: FieldRangerMockState) => void): void {
  const nextAgentActivities: Record<string, AgentActivity[]> = {};
  Object.entries(state.agentActivities).forEach(([key, list]) => {
    nextAgentActivities[key] = [...list];
  });

  const next: FieldRangerMockState = {
    ...state,
    projects: [...state.projects],
    agents: [...state.agents],
    agentActivities: nextAgentActivities,
    contacts: [...state.contacts],
    locations: [...state.locations],
    reviewItems: [...state.reviewItems],
    qcChecks: [...state.qcChecks],
    disputes: [...state.disputes],
    fieldAgentResponses: [...state.fieldAgentResponses],
    fielding: state.fielding.map((row) => ({ ...row })),
    quotas: { ...state.quotas, quotas: [...state.quotas.quotas] },
    currentUser: { ...state.currentUser },
  };
  recipe(next);
  state = next;
  listeners.forEach((listener) => listener());
}

export function addAgent(input: NewAgentInput, qpSyncFailed = false): Agent {
  const id = nextAgentId(state.agents);
  const color = AGENT_AVATAR_COLOR;
  const agent: Agent = {
    id,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim() || null,
    roles: input.roles.length > 0 ? input.roles : ['FIELD_AGENT'],
    status: qpSyncFailed ? 'INVITED' : 'INVITED',
    lastActiveAt: null,
    inviteStatus: qpSyncFailed ? 'FAILED' : 'SENT',
    joinedAt: null,
    organization: 'Maharashtra Field Research',
    color,
    projectIds: [],
  };
  mutate((draft) => {
    draft.agents.push(agent);
    if (!draft.agentActivities[agent.id]) {
      draft.agentActivities[agent.id] = [];
    }
    pushActivity(draft.agentActivities, agent.id, {
      type: 'INVITE_SENT',
      label: qpSyncFailed ? 'Invitation failed to send' : 'Invitation sent',
      occurredAt: NOW.toISOString(),
    });
  });
  return agent;
}

export function deactivateAgent(agentId: string): void {
  mutate((draft) => {
    const agent = draft.agents.find((a) => a.id === agentId);
    if (!agent || agent.status === 'DEACTIVATED') return;
    agent.status = 'DEACTIVATED';
    agent.projectIds = [];
    draft.projects.forEach((project) => {
      if (project.agentIds.includes(agentId)) {
        project.agentIds = project.agentIds.filter((id) => id !== agentId);
        project.agentCount = project.agentIds.length;
      }
      if (project.qcReviewerIds.includes(agentId)) {
        project.qcReviewerIds = project.qcReviewerIds.filter((id) => id !== agentId);
      }
    });
    pushActivity(draft.agentActivities, agentId, {
      type: 'DEACTIVATED',
      label: 'Account deactivated',
      occurredAt: NOW.toISOString(),
    });
  });
}

export function resendInvitation(agentId: string): void {
  mutate((draft) => {
    const agent = draft.agents.find((a) => a.id === agentId);
    if (!agent) return;
    agent.inviteStatus = 'SENT';
    if (agent.status === 'INVITED') {
      agent.status = 'INVITED';
    }
    pushActivity(draft.agentActivities, agentId, {
      type: 'INVITE_RESENT',
      label: 'Invitation resent',
      occurredAt: NOW.toISOString(),
    });
  });
}

export function saveAgentRoles(agentId: string, roles: AgentOrgRole[]): void {
  mutate((draft) => {
    const agent = draft.agents.find((a) => a.id === agentId);
    if (!agent) return;
    agent.roles = roles.length > 0 ? roles : ['FIELD_AGENT'];
  });
}

export function addLocation(input: LocationInput): Location {
  const location: Location = {
    id: nextLocationId(state.locations),
    name: input.name.trim(),
    latitude: input.latitude,
    longitude: input.longitude,
    radiusKm: input.radiusKm,
    address: input.address ?? null,
    note: input.note.trim() || null,
    isArchived: false,
  };
  mutate((draft) => {
    draft.locations.push(location);
  });
  return location;
}

export function updateLocation(locationId: string, input: LocationInput): void {
  mutate((draft) => {
    const loc = draft.locations.find((l) => l.id === locationId);
    if (!loc || loc.isArchived) return;
    loc.name = input.name.trim();
    loc.latitude = input.latitude;
    loc.longitude = input.longitude;
    loc.radiusKm = input.radiusKm;
    loc.note = input.note.trim() || null;
    if (input.address !== undefined) {
      loc.address = input.address;
    }
  });
}

export function archiveLocation(locationId: string): void {
  mutate((draft) => {
    const loc = draft.locations.find((l) => l.id === locationId);
    if (!loc) return;
    loc.isArchived = true;
    draft.projects.forEach((project) => {
      project.locationIds = project.locationIds.filter((id) => id !== locationId);
      Object.keys(project.agentLocationMap ?? {}).forEach((agentId) => {
        project.agentLocationMap[agentId] = (project.agentLocationMap[agentId] ?? []).filter(
          (id) => id !== locationId,
        );
      });
    });
    draft.fielding.forEach((row) => {
      if (row.activeLocationId === locationId) row.activeLocationId = null;
    });
  });
}

const REJECTION_LABELS: Record<RejectionReason, string> = {
  GPS_OUTSIDE_AREA: 'GPS outside area',
  GPS_MISSING: 'GPS missing',
  AUDIO_MISSING: 'Audio missing',
  AUDIO_INVALID: 'Audio not an interview',
  TOO_FAST: 'Completed too fast',
  DUPLICATE_RESPONDENT: 'Duplicate respondent',
  NOT_ASSIGNED_CONTACT: 'Not an assigned contact',
  ANSWERS_IMPLAUSIBLE: 'Answers implausible',
  OTHER: 'Other',
};

export function fileAgentDispute(
  responseId: string,
  agentNote: string,
  agent: Agent,
): boolean {
  let ok = false;
  mutate((draft) => {
    const response = draft.fieldAgentResponses.find((r) => r.id === responseId);
    if (!response || response.status !== 'REJECTED' || response.disputeStatus !== 'NONE') {
      return;
    }
    const project = draft.projects.find((p) => p.id === response.projectId);
    if (!project) return;

    response.disputeStatus = 'DISPUTED';
    draft.disputes.push({
      id: `dsp-${draft.disputes.length + 1}`,
      projectId: response.projectId,
      assignmentId: response.assignmentId,
      responseId: response.assignmentId,
      respondentName: response.respondentName,
      agentId: agent.id,
      agentName: agent.name,
      agentNote: agentNote.trim(),
      rejectionReason: response.rejectionReason ?? 'OTHER',
      rejectionNote: response.rejectionReason
        ? REJECTION_LABELS[response.rejectionReason]
        : null,
      status: 'OPEN',
      managerReply: null,
      createdAt: NOW.toISOString(),
    });
    ok = true;
  });
  return ok;
}

export async function delay(ms = 400): Promise<void> {
  await new Promise<void>((resolve) => {
    if (typeof window !== 'undefined') {
      window.setTimeout(resolve, ms);
    } else {
      resolve();
    }
  });
}

export function readWizardDraft(): CreateProjectWizardDraft | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(CREATE_PROJECT_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CreateProjectWizardDraft;
  } catch {
    return null;
  }
}

export function saveWizardDraft(draft: CreateProjectWizardDraft): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(CREATE_PROJECT_STORAGE_KEY, JSON.stringify(draft));
}

export function clearWizardDraft(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(CREATE_PROJECT_STORAGE_KEY);
}

export function surveyNameById(surveyId: string | null): string | null {
  if (!surveyId) return null;
  return MOCK_SURVEYS.find((s) => s.id === surveyId)?.name ?? null;
}

export function generateProjectId(): string {
  return `prj-${Date.now()}`;
}

export function generateAgentId(): string {
  return `agt-${Date.now()}`;
}

export function generateContactId(): string {
  return `cnt-w-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export interface UpsertProjectFromWizardInput {
  id: string;
  status: ProjectStatus;
  basic: CreateProjectWizardDraft['basicDetails'];
  surveyId: string | null;
  agentIds: string[];
  locationIds: string[];
  agentLocationMap?: Record<string, string[]>;
  wizardContacts: WizardContactDraft[];
  auditConfig: AuditConfig;
  qcConfig: QcConfig;
  wizardStep: number;
}

export function upsertProjectFromWizard(input: UpsertProjectFromWizardInput): Project {
  const now = new Date().toISOString();
  const existing = state.projects.find((p) => p.id === input.id);
  const surveyName = surveyNameById(input.surveyId);
  const agentLocationMap: Record<string, string[]> = {};
  input.agentIds.forEach((agentId) => {
    const locs = (input.agentLocationMap?.[agentId] ?? []).filter((id) =>
      input.locationIds.includes(id),
    );
    agentLocationMap[agentId] = locs;
  });

  const project: Project = {
    id: input.id,
    name: input.basic.name.trim(),
    description: input.basic.description.trim(),
    studyType: input.basic.studyType,
    collectionMode: input.basic.collectionMode,
    status: input.status,
    questionproSurveyId: input.surveyId,
    questionproSurveyName: surveyName,
    startDate: input.basic.startDate,
    endDate: input.basic.endDate,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    lastSyncedAt: existing?.lastSyncedAt ?? null,
    respondentCount:
      input.basic.collectionMode === 'ASSIGNED' ? input.wizardContacts.length : 0,
    agentCount: input.agentIds.length,
    completedSubmissionCount: existing?.completedSubmissionCount ?? 0,
    agentIds: [...input.agentIds],
    qcReviewerIds: existing?.qcReviewerIds ? [...existing.qcReviewerIds] : [],
    locationIds: [...input.locationIds],
    agentLocationMap,
    auditConfig: { ...input.auditConfig },
    qcConfig: { ...input.qcConfig },
    wizardStep: input.wizardStep,
  };

  const defaultList =
    input.basic.collectionMode === 'ASSIGNED' ? getDefaultContactListMeta() : null;
  if (defaultList && input.wizardContacts.length > 0) {
    ensureContactsOnDefaultList(
      input.wizardContacts.map((contact) => ({
        name: contact.name,
        email: contact.email,
        phone: contact.phone,
      })),
      'respondents',
    );
  }

  mutate((draft) => {
    const idx = draft.projects.findIndex((p) => p.id === input.id);
    if (idx >= 0) {
      draft.projects[idx] = project;
    } else {
      draft.projects.push(project);
    }

    input.agentIds.forEach((agentId) => {
      const agent = draft.agents.find((a) => a.id === agentId);
      if (agent && !agent.projectIds.includes(input.id)) {
        agent.projectIds = [...agent.projectIds, input.id];
      }
      ensureFieldingRow(draft, input.id, agentId);
    });

    draft.fielding = draft.fielding.filter(
      (row) => row.projectId !== input.id || input.agentIds.includes(row.agentId),
    );

    if (input.basic.collectionMode === 'ASSIGNED') {
      draft.contacts = draft.contacts.filter((c) => c.projectId !== input.id);
      input.wizardContacts.forEach((contact) => {
        draft.contacts.push({
          id: contact.id,
          projectId: input.id,
          name: contact.name,
          phone: contact.phone,
          email: contact.email,
          assignedAgentId: contact.assignedAgentId,
          waveName: null,
          status: 'NOT_STARTED',
          lastActivityAt: null,
          listName: defaultList?.name ?? 'Default',
          sourceListId: defaultList?.id ?? null,
        });
      });
    }
  });

  return project;
}

export function addAgentToStore(agent: Agent): void {
  mutate((draft) => {
    draft.agents.push(agent);
  });
}

export function updateReviewItem(
  itemId: string,
  patch: Partial<Pick<ReviewQueueItem, 'reviewStatus' | 'rejectionReason' | 'rejectionNote'>>,
): void {
  mutate((draft) => {
    const item = draft.reviewItems.find((r) => r.id === itemId);
    if (!item) return;
    Object.assign(item, patch);
  });
}

export function bulkUpdateReviewItems(
  itemIds: string[],
  patch: Partial<Pick<ReviewQueueItem, 'reviewStatus' | 'rejectionReason' | 'rejectionNote'>>,
): void {
  mutate((draft) => {
    draft.reviewItems.forEach((item) => {
      if (itemIds.includes(item.id)) {
        Object.assign(item, patch);
      }
    });
  });
}

export function resolveDispute(
  disputeId: string,
  status: Extract<DisputeStatus, 'REVERSED' | 'UPHELD'>,
  managerReply: string,
): void {
  mutate((draft) => {
    const dispute = draft.disputes.find((d) => d.id === disputeId);
    if (!dispute) return;
    dispute.status = status;
    dispute.managerReply = managerReply.trim() || null;
    if (status === 'REVERSED') {
      const review = draft.reviewItems.find(
        (r) => r.questionproResponseId === dispute.responseId,
      );
      if (review) {
        review.reviewStatus = 'APPROVED';
        review.rejectionReason = null;
        review.rejectionNote = null;
      }
    }
  });
}

export function updateProjectAuditConfig(projectId: string, auditConfig: AuditConfig): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    project.auditConfig = { ...auditConfig };
    project.updatedAt = new Date().toISOString();
  });
}

export function updateProjectQcConfig(projectId: string, qcConfig: QcConfig): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    project.qcConfig = { ...qcConfig };
    project.updatedAt = new Date().toISOString();
  });
}

export function updateProjectQcReviewers(projectId: string, qcReviewerIds: string[]): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    project.qcReviewerIds = [...qcReviewerIds];
    project.updatedAt = new Date().toISOString();
  });
}

export function addAgentsToProject(projectId: string, agentIds: string[]): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    const merged = new Set([...project.agentIds, ...agentIds]);
    project.agentIds = [...merged];
    project.agentCount = project.agentIds.length;
    project.updatedAt = new Date().toISOString();
    if (!project.agentLocationMap) project.agentLocationMap = {};
    agentIds.forEach((agentId) => {
      const agent = draft.agents.find((a) => a.id === agentId);
      if (agent && !agent.projectIds.includes(projectId)) {
        agent.projectIds = [...agent.projectIds, projectId];
      }
      if (!(agentId in project.agentLocationMap)) {
        project.agentLocationMap[agentId] = [];
      }
      ensureFieldingRow(draft, projectId, agentId);
    });
  });
}

export function removeAgentFromProject(projectId: string, agentId: string): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    project.agentIds = project.agentIds.filter((id) => id !== agentId);
    project.agentCount = project.agentIds.length;
    if (project.agentLocationMap) {
      delete project.agentLocationMap[agentId];
    }
    project.updatedAt = new Date().toISOString();
    const agent = draft.agents.find((a) => a.id === agentId);
    if (agent) {
      agent.projectIds = agent.projectIds.filter((id) => id !== projectId);
    }
    draft.fielding = draft.fielding.filter(
      (row) => !(row.projectId === projectId && row.agentId === agentId),
    );
  });
}

/** Assign an agent to a location (adds location; keeps other assignments). */
export function assignAgentToLocation(
  projectId: string,
  agentId: string,
  locationId: string,
): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    if (!project.agentIds.includes(agentId) || !project.locationIds.includes(locationId)) return;
    if (!project.agentLocationMap) project.agentLocationMap = {};
    const current = project.agentLocationMap[agentId] ?? [];
    if (!current.includes(locationId)) {
      project.agentLocationMap[agentId] = [...current, locationId];
    }
    project.updatedAt = new Date().toISOString();
    ensureFieldingRow(draft, projectId, agentId);
  });
}

/** Move agent to exactly one location (or unassign if locationId is null). */
export function setAgentLocations(
  projectId: string,
  agentId: string,
  locationIds: string[],
): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project || !project.agentIds.includes(agentId)) return;
    if (!project.agentLocationMap) project.agentLocationMap = {};
    project.agentLocationMap[agentId] = locationIds.filter((id) =>
      project.locationIds.includes(id),
    );
    project.updatedAt = new Date().toISOString();
    const row = ensureFieldingRow(draft, projectId, agentId);
    if (
      row.activeLocationId &&
      !project.agentLocationMap[agentId].includes(row.activeLocationId)
    ) {
      row.activeLocationId = project.agentLocationMap[agentId][0] ?? null;
    }
  });
}

export function deployAgentToLocation(
  projectId: string,
  agentId: string,
  locationId: string,
): void {
  setAgentLocations(projectId, agentId, [locationId]);
}

export function addLocationToProject(projectId: string, locationId: string): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    if (!project.locationIds.includes(locationId)) {
      project.locationIds = [...project.locationIds, locationId];
      project.updatedAt = new Date().toISOString();
    }
  });
}

export function removeLocationFromProject(projectId: string, locationId: string): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;
    project.locationIds = project.locationIds.filter((id) => id !== locationId);
    Object.keys(project.agentLocationMap ?? {}).forEach((agentId) => {
      project.agentLocationMap[agentId] = (project.agentLocationMap[agentId] ?? []).filter(
        (id) => id !== locationId,
      );
    });
    draft.fielding.forEach((row) => {
      if (row.projectId === projectId && row.activeLocationId === locationId) {
        row.activeLocationId = null;
      }
    });
    project.updatedAt = new Date().toISOString();
  });
}

export function updateAgentFielding(
  projectId: string,
  agentId: string,
  patch: Partial<
    Pick<
      ProjectAgentFielding,
      | 'status'
      | 'activeLocationId'
      | 'connectivity'
      | 'geofence'
      | 'surveyReady'
      | 'lastSeenAt'
      | 'lastSyncAt'
      | 'checkedInAt'
      | 'checkedOutAt'
      | 'responsesToday'
      | 'responsesInGeofence'
      | 'responsesOutGeofence'
    >
  >,
): void {
  mutate((draft) => {
    const row = ensureFieldingRow(draft, projectId, agentId);
    Object.assign(row, patch);
  });
}

export function agentCheckIn(
  projectId: string,
  agentId: string,
  locationId: string | null,
): void {
  const now = new Date().toISOString();
  updateAgentFielding(projectId, agentId, {
    status: 'CHECKED_IN',
    activeLocationId: locationId,
    connectivity: 'ONLINE',
    geofence: locationId ? 'IN' : 'UNKNOWN',
    surveyReady: true,
    checkedInAt: now,
    checkedOutAt: null,
    lastSeenAt: now,
  });
}

export function agentStartCollecting(projectId: string, agentId: string): void {
  const now = new Date().toISOString();
  updateAgentFielding(projectId, agentId, {
    status: 'COLLECTING',
    connectivity: 'ONLINE',
    lastSeenAt: now,
  });
}

export function agentCheckOut(projectId: string, agentId: string): void {
  const now = new Date().toISOString();
  updateAgentFielding(projectId, agentId, {
    status: 'CHECKED_OUT',
    checkedOutAt: now,
    lastSeenAt: now,
    lastSyncAt: now,
  });
}

export function markAgentSurveyReady(
  projectId: string,
  agentId: string,
  ready: boolean,
): void {
  updateAgentFielding(projectId, agentId, { surveyReady: ready });
}

export function simulateManagerCheckIn(
  projectId: string,
  agentId: string,
  locationId: string,
): void {
  agentCheckIn(projectId, agentId, locationId);
}

export type { FieldingStatus };

export function addContactsToProject(projectId: string, contacts: Contact[]): void {
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    contacts.forEach((contact) => {
      draft.contacts.push({ ...contact, projectId });
    });
    if (project && project.collectionMode === 'ASSIGNED') {
      project.respondentCount = draft.contacts.filter((c) => c.projectId === projectId).length;
      project.updatedAt = new Date().toISOString();
    }
  });
}

export function updateContactInStore(
  contactId: string,
  patch: Partial<Pick<Contact, 'name' | 'phone' | 'email' | 'assignedAgentId'>>,
): void {
  mutate((draft) => {
    const contact = draft.contacts.find((c) => c.id === contactId);
    if (!contact) return;
    Object.assign(contact, patch);
  });
}

export function removeContactFromProject(contactId: string): void {
  mutate((draft) => {
    const contact = draft.contacts.find((c) => c.id === contactId);
    if (!contact) return;
    draft.contacts = draft.contacts.filter((c) => c.id !== contactId);
    const project = draft.projects.find((p) => p.id === contact.projectId);
    if (project && project.collectionMode === 'ASSIGNED') {
      project.respondentCount = draft.contacts.filter((c) => c.projectId === project.id).length;
      project.updatedAt = new Date().toISOString();
    }
  });
}

export function bulkAssignContacts(contactIds: string[], agentId: string | null): void {
  mutate((draft) => {
    draft.contacts.forEach((contact) => {
      if (contactIds.includes(contact.id)) {
        contact.assignedAgentId = agentId;
      }
    });
  });
}

/** Round-robin assignment across the given field agents. */
export function autoAssignContacts(contactIds: string[], agentIds: string[]): number {
  if (agentIds.length === 0 || contactIds.length === 0) return 0;
  let assigned = 0;
  mutate((draft) => {
    const targets = draft.contacts.filter((contact) => contactIds.includes(contact.id));
    targets.forEach((contact, index) => {
      contact.assignedAgentId = agentIds[index % agentIds.length];
      assigned += 1;
    });
  });
  return assigned;
}

export function importListContactsToProject(
  projectId: string,
  list: { id: string; name: string },
  rows: Array<{ name: string; phone: string; email: string | null }>,
  agentIdsForAssignment?: string[],
): { added: number; skipped: number; addedContactIds: string[] } {
  let added = 0;
  let skipped = 0;
  const addedContactIds: string[] = [];
  mutate((draft) => {
    const project = draft.projects.find((p) => p.id === projectId);
    if (!project) return;

    const existing = draft.contacts.filter((c) => c.projectId === projectId);
    const seen = new Set(
      existing.map((c) => `${(c.email ?? '').toLowerCase()}|${c.phone.replace(/\s+/g, '')}`),
    );

    let addedIndex = 0;
    const assignmentAgentIds =
      agentIdsForAssignment && agentIdsForAssignment.length > 0 ? agentIdsForAssignment : null;

    rows.forEach((row) => {
      const key = `${(row.email ?? '').toLowerCase()}|${row.phone.replace(/\s+/g, '')}`;
      if (seen.has(key) && (row.email || row.phone)) {
        skipped += 1;
        return;
      }
      seen.add(key);
      const newId = generateContactId();
      draft.contacts.push({
        id: newId,
        projectId,
        name: row.name,
        phone: row.phone || '—',
        email: row.email,
        assignedAgentId:
          assignmentAgentIds?.[addedIndex % assignmentAgentIds.length] ?? null,
        waveName: null,
        status: 'NOT_STARTED',
        lastActivityAt: null,
        listName: list.name,
        sourceListId: list.id,
      });
      added += 1;
      addedContactIds.push(newId);
      addedIndex += 1;
    });

    if (project.collectionMode === 'ASSIGNED') {
      project.respondentCount = draft.contacts.filter((c) => c.projectId === projectId).length;
      project.updatedAt = new Date().toISOString();
    }
  });
  return { added, skipped, addedContactIds };
}

export function updateQcCheck(
  checkId: string,
  patch: Partial<
    Pick<QcCheck, 'stage' | 'verdict' | 'decision' | 'flags' | 'confidence' | 'updatedAt'>
  >,
): void {
  mutate((draft) => {
    const check = draft.qcChecks.find((c) => c.id === checkId);
    if (!check) return;
    Object.assign(check, patch);
    check.updatedAt = new Date().toISOString();
  });
}

export function applyHumanQcVerdict(checkId: string, verdict: QcVerdict): void {
  mutate((draft) => {
    const check = draft.qcChecks.find((c) => c.id === checkId);
    if (!check) return;
    check.verdict = verdict;
    check.decision = 'HUMAN_APPLIED';
    check.stage = 'DECIDED';
    check.updatedAt = new Date().toISOString();
  });
}

export function undoQcDecision(checkId: string): void {
  mutate((draft) => {
    const check = draft.qcChecks.find((c) => c.id === checkId);
    if (!check) return;
    check.decision = 'PENDING_HUMAN';
    check.stage = 'VERDICT_READY';
    check.updatedAt = new Date().toISOString();
  });
}

export function rejectReviewItem(
  itemId: string,
  reason: RejectionReason,
  note: string,
): void {
  updateReviewItem(itemId, {
    reviewStatus: 'REJECTED',
    rejectionReason: reason,
    rejectionNote: note.trim() || null,
  });
}

export function approveReviewItem(itemId: string): void {
  updateReviewItem(itemId, {
    reviewStatus: 'APPROVED',
    rejectionReason: null,
    rejectionNote: null,
  });
}