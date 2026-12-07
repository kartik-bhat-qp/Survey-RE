export type UserRole = 'MANAGER' | 'QC_REVIEWER' | 'FIELD_AGENT';

export interface User {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
  role: UserRole;
}

export type ProjectStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';

export type StudyType = 'SINGLE' | 'LONGITUDINAL';

export type CollectionMode = 'OPEN' | 'ASSIGNED';

export type ResponseMode = 'NONE' | 'OPEN' | 'QUOTA';

export type AuditCapturePoint = 'SURVEY_START' | 'SURVEY_END' | 'SURVEY_START_AND_END';

export interface AuditConfig {
  enabled: boolean;
  recordAudio: boolean;
  capturePicture: boolean;
  captureLocation: boolean;
  /** @deprecated Prefer pictureCapturePoint / locationCapturePoint */
  capturePoint: AuditCapturePoint;
  pictureCapturePoint: AuditCapturePoint;
  locationCapturePoint: AuditCapturePoint;
  audioStartQuestionId: string | null;
  audioDurationSeconds: number | null;
}

export interface QcScreeningRule {
  id: string;
  label: string;
}

export interface QcConfig {
  enabled: boolean;
  autonomy: QcAutonomy;
  escalationThreshold: number;
  speedingEnabled: boolean;
  speedingBelowPercent: number;
  aiAnswerReviewEnabled: boolean;
  locationFlagEnabled: boolean;
  questionproSignalsEnabled: boolean;
  spotCheckPercent: number;
  callbackEnabled: boolean;
  agencyName: string;
  demoPhoneNumber: string;
  phoneQuestionMode: 'AUTO' | 'MANUAL';
  emailQuestionMode: 'AUTO' | 'MANUAL' | 'NONE';
  ringSeconds: number;
  maxCallSeconds: number;
  reaskQuestionCount: number;
  screeningRules: QcScreeningRule[];
}

export interface Project {
  id: string;
  name: string;
  description: string;
  studyType: StudyType;
  collectionMode: CollectionMode;
  status: ProjectStatus;
  questionproSurveyId: string | null;
  questionproSurveyName: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
  lastSyncedAt: string | null;
  respondentCount: number;
  agentCount: number;
  completedSubmissionCount: number;
  agentIds: string[];
  qcReviewerIds: string[];
  locationIds: string[];
  /** agentId → assigned locationIds. Empty array = unassigned (reserve pool). */
  agentLocationMap: Record<string, string[]>;
  auditConfig: AuditConfig;
  qcConfig: QcConfig;
  wizardStep?: number;
}

export type FieldingStatus =
  | 'NOT_CHECKED_IN'
  | 'CHECKED_IN'
  | 'COLLECTING'
  | 'CHECKED_OUT';

export type ConnectivityStatus = 'ONLINE' | 'OFFLINE';

export type GeofencePresence = 'IN' | 'OUT' | 'UNKNOWN';

/** Day-of fielding presence for one agent on one project. */
export interface ProjectAgentFielding {
  projectId: string;
  agentId: string;
  /** Location they checked into; null until check-in. */
  activeLocationId: string | null;
  status: FieldingStatus;
  connectivity: ConnectivityStatus;
  geofence: GeofencePresence;
  surveyReady: boolean;
  lastSeenAt: string | null;
  lastSyncAt: string | null;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  responsesToday: number;
  responsesInGeofence: number;
  responsesOutGeofence: number;
}

export interface ProjectDashboardMetrics {
  totalRespondents: number;
  responsesCollected: number;
  offListResponses?: number;
  completionRate: number | null;
  activeAgents: number;
  pendingRespondents: number;
}

export interface AgentPerformanceRow {
  agentId: string;
  name: string;
  email: string;
  assigned: number;
  completed: number;
  percentage: number;
  lastActiveAt: string | null;
}

export interface QuotaOption {
  label: string;
  target: number;
  completed: number;
}

export interface Quota {
  id: string;
  name: string;
  quotaType: 'CRITERIA' | 'QUESTION' | 'ADVANCED' | 'UNKNOWN';
  target: number;
  completed: number;
  percentage: number;
  options: QuotaOption[];
}

export interface QuotaSet {
  fetchedAt: string;
  quotas: Quota[];
}

export type AgentStatus = 'ACTIVE' | 'INVITED' | 'DEACTIVATED';

export type AgentOrgRole = 'FIELD_AGENT' | 'QC_REVIEWER';

export type InviteStatus = 'NOT_SENT' | 'SENT' | 'FAILED';

export interface AgentDevice {
  model: string;
  platform: string;
  osVersion: string;
  appVersion: string;
  lastSignInAt: string | null;
  syncedResponses: number;
}

export interface AgentActivity {
  id: string;
  type:
    | 'INVITE_SENT'
    | 'INVITE_RESENT'
    | 'JOINED'
    | 'DEACTIVATED'
    | 'REACTIVATED'
    | 'RESPONSES_SYNCED';
  label: string;
  occurredAt: string;
}

export interface Agent {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  roles: AgentOrgRole[];
  status: AgentStatus;
  lastActiveAt: string | null;
  inviteStatus?: InviteStatus;
  joinedAt: string | null;
  organization: string;
  color: string;
  device?: AgentDevice;
  projectIds: string[];
}

export interface NewAgentInput {
  name: string;
  email: string;
  phone: string;
  roles: AgentOrgRole[];
}

export interface LocationInput {
  name: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  note: string;
  address?: string | null;
}

export interface Location {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  address: string | null;
  note: string | null;
  isArchived: boolean;
}

export type ContactStatus = 'NOT_STARTED' | 'COMPLETED' | 'IN_PROGRESS';

export interface Contact {
  id: string;
  projectId: string;
  name: string;
  phone: string;
  email: string | null;
  assignedAgentId: string | null;
  waveName: string | null;
  status: ContactStatus;
  lastActivityAt: string | null;
  /** Present when imported from an org contact list. */
  listName?: string | null;
  sourceListId?: string | null;
}

export type ReviewStatus = 'UNVERIFIED' | 'APPROVED' | 'REJECTED';

export type RejectionReason =
  | 'GPS_OUTSIDE_AREA'
  | 'GPS_MISSING'
  | 'AUDIO_MISSING'
  | 'AUDIO_INVALID'
  | 'TOO_FAST'
  | 'DUPLICATE_RESPONDENT'
  | 'NOT_ASSIGNED_CONTACT'
  | 'ANSWERS_IMPLAUSIBLE'
  | 'OTHER';

export interface ReviewEvidence {
  deviceType: string;
  imageCount: number;
  audioCount: number;
  locationCount: number;
}

export interface ReviewQueueItem {
  id: string;
  projectId: string;
  assignmentId: string;
  questionproResponseId: string;
  respondentName: string;
  agentId: string;
  agentName: string;
  collectedAt: string;
  reviewStatus: ReviewStatus;
  rejectionReason: RejectionReason | null;
  rejectionNote: string | null;
  evidence: ReviewEvidence | null;
}

export type QcAutonomy = 'SHADOW' | 'ASSIST' | 'AUTOPILOT';

export type QcStage =
  | 'QUEUED'
  | 'CHECKING'
  | 'CLEARED'
  | 'FLAGGED'
  | 'CALLING'
  | 'CALL_DONE'
  | 'CALL_FAILED'
  | 'VERDICT_READY'
  | 'DECIDED'
  | 'ERROR';

export type QcVerdict = 'APPROVE' | 'REJECT' | 'REVERIFY';

export type QcDecision =
  | 'AUTO_APPLIED'
  | 'HUMAN_APPLIED'
  | 'HUMAN_OVERRIDDEN'
  | 'PENDING_HUMAN';

export type QcFlagSeverity = 'HIGH' | 'MEDIUM';

export type QcFlagSource = 'RULE' | 'AI' | 'QUESTIONPRO';

export interface QcFlag {
  key: string;
  label: string;
  severity: QcFlagSeverity;
  evidence: string;
  source: QcFlagSource;
}

export interface QcCheck {
  id: string;
  projectId: string;
  responseId: string;
  respondentName: string;
  agentId: string;
  agentName: string;
  stage: QcStage;
  flags: QcFlag[];
  verdict: QcVerdict | null;
  confidence: number | null;
  decision: QcDecision | null;
  updatedAt: string;
}

export type DisputeStatus = 'OPEN' | 'REVERSED' | 'UPHELD';

export interface Dispute {
  id: string;
  projectId: string;
  assignmentId: string;
  responseId: string;
  respondentName: string;
  agentId: string;
  agentName: string;
  agentNote: string;
  rejectionReason: RejectionReason;
  rejectionNote: string | null;
  status: DisputeStatus;
  managerReply: string | null;
  createdAt: string;
}

export interface FieldAgentResponse {
  id: string;
  projectId: string;
  assignmentId: string;
  respondentName: string;
  collectedAt: string;
  status: ReviewStatus;
  rejectionReason: RejectionReason | null;
  disputeStatus: 'NONE' | 'DISPUTED' | 'ACCEPTED' | 'DECLINED';
}

export interface WizardContactDraft {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  assignedAgentId: string | null;
}

export type MockSurveyFolderId =
  | 'my-surveys'
  | 'academic'
  | 'demo'
  | 'product'
  | 'question-types'
  | 'temporary';

export interface MockSurveyOption {
  id: string;
  name: string;
  status: 'Published' | 'Draft' | 'Active' | 'Paused' | 'Completed';
  createdOn: string;
  completedResponses: number;
  questionCount: number;
  estimatedMinutes: number;
  folder: MockSurveyFolderId;
}

export interface CreateProjectWizardDraft {
  projectId: string | null;
  currentStep: number;
  basicDetails: {
    name: string;
    description: string;
    studyType: StudyType;
    collectionMode: CollectionMode;
    responseMode: ResponseMode;
    responseTarget: number | null;
    startDate: string | null;
    endDate: string | null;
  };
  surveyId: string | null;
  auditConfig: AuditConfig;
  qcConfig: QcConfig;
  agentIds: string[];
  locationIds: string[];
  agentLocationMap: Record<string, string[]>;
  wizardContacts: WizardContactDraft[];
  savedAt: string;
}

export interface FieldRangerMockState {
  currentUser: User;
  projects: Project[];
  agents: Agent[];
  agentActivities: Record<string, AgentActivity[]>;
  contacts: Contact[];
  locations: Location[];
  reviewItems: ReviewQueueItem[];
  qcChecks: QcCheck[];
  disputes: Dispute[];
  quotas: QuotaSet;
  fieldAgentResponses: FieldAgentResponse[];
  fielding: ProjectAgentFielding[];
}