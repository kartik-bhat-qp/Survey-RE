import type {
  AuditCapturePoint,
  AuditConfig,
  CollectionMode,
  CreateProjectWizardDraft,
  QcConfig,
} from '@field-ranger/types/models';

export type WizardStepId =
  | 'basic'
  | 'survey'
  | 'audit'
  | 'agents'
  | 'locations'
  | 'contacts'
  | 'qc'
  | 'review';

export type WizardStepDef = { id: WizardStepId; label: string; subtitle: string };

export const WIZARD_STEPS: WizardStepDef[] = [
  {
    id: 'basic',
    label: 'Basic Details',
    subtitle: 'Set up the basic details for your offline data collection project.',
  },
  {
    id: 'survey',
    label: 'Survey/Waves',
    subtitle: 'Link surveys and configure waves for your study.',
  },
  {
    id: 'audit',
    label: 'Audit',
    subtitle: 'Enable auditing to capture audio, photos, and location during interviews.',
  },
  {
    id: 'agents',
    label: 'Field Team',
    subtitle: 'Select field agents and QC reviewers to assign to this project.',
  },
  {
    id: 'locations',
    label: 'Locations',
    subtitle: 'Choose where interviews happen. Optional.',
  },
  {
    id: 'contacts',
    label: 'Contacts',
    subtitle:
      'Add people from your Contacts lists, then assign them to Field Agents. Unassigned contacts are allowed.',
  },
  {
    id: 'qc',
    label: 'Quality Control',
    subtitle: 'Let an AI agent check every response, and choose how much it decides on its own.',
  },
  {
    id: 'review',
    label: 'Review',
    subtitle: 'Review your project configuration before creating.',
  },
];

/** Contacts is only available for Assigned collection mode. */
export function getVisibleWizardSteps(collectionMode: CollectionMode): WizardStepDef[] {
  if (collectionMode === 'ASSIGNED') return WIZARD_STEPS;
  return WIZARD_STEPS.filter((step) => step.id !== 'contacts');
}

export const DEFAULT_AUDIT: AuditConfig = {
  enabled: false,
  recordAudio: false,
  capturePicture: false,
  captureLocation: false,
  capturePoint: 'SURVEY_START_AND_END',
  pictureCapturePoint: 'SURVEY_START_AND_END',
  locationCapturePoint: 'SURVEY_START',
  audioStartQuestionId: null,
  audioDurationSeconds: 900,
};

export const DEFAULT_QC: QcConfig = {
  enabled: true,
  autonomy: 'ASSIST',
  escalationThreshold: 80,
  speedingEnabled: true,
  speedingBelowPercent: 40,
  aiAnswerReviewEnabled: true,
  locationFlagEnabled: true,
  questionproSignalsEnabled: true,
  spotCheckPercent: 0,
  callbackEnabled: true,
  agencyName: '',
  demoPhoneNumber: '',
  phoneQuestionMode: 'AUTO',
  emailQuestionMode: 'AUTO',
  ringSeconds: 30,
  maxCallSeconds: 180,
  reaskQuestionCount: 2,
  screeningRules: [],
};

export const EMPTY_BASIC: CreateProjectWizardDraft['basicDetails'] = {
  name: '',
  description: '',
  studyType: 'SINGLE',
  collectionMode: 'OPEN',
  responseMode: 'NONE',
  responseTarget: null,
  startDate: null,
  endDate: null,
};

export const AUDIO_START_OPTIONS = [
  { value: 'start', label: 'From the start of the survey' },
  { value: 'q-intro', label: 'After introduction' },
  { value: 'q-consent', label: 'After consent question' },
];

export const CAPTURE_POINT_OPTIONS: { value: AuditCapturePoint; label: string }[] = [
  { value: 'SURVEY_START', label: 'Start of the survey' },
  { value: 'SURVEY_END', label: 'End of the survey' },
  { value: 'SURVEY_START_AND_END', label: 'Start and End of the survey' },
];

export function normalizeAudit(raw?: Partial<AuditConfig> | null): AuditConfig {
  const capturePoint = raw?.capturePoint ?? DEFAULT_AUDIT.capturePoint;
  return {
    ...DEFAULT_AUDIT,
    ...raw,
    capturePoint,
    pictureCapturePoint: raw?.pictureCapturePoint ?? capturePoint,
    locationCapturePoint: raw?.locationCapturePoint ?? DEFAULT_AUDIT.locationCapturePoint,
    audioDurationSeconds: raw?.audioDurationSeconds ?? DEFAULT_AUDIT.audioDurationSeconds,
  };
}

export function normalizeQc(raw?: Partial<QcConfig> | null): QcConfig {
  return {
    ...DEFAULT_QC,
    ...raw,
    screeningRules: raw?.screeningRules ?? DEFAULT_QC.screeningRules,
  };
}

export function capturePreviewCount(point: AuditCapturePoint): number {
  return point === 'SURVEY_START_AND_END' ? 2 : 1;
}

export function formatDuration(totalSeconds: number | null): string {
  const seconds = Math.max(0, totalSeconds ?? 0);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseDuration(value: string): number {
  const parts = value.split(':').map((p) => Number(p.trim()));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) return 900;
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export function formatRadiusLabel(radiusKm: number): string {
  if (radiusKm < 1) {
    const meters = Math.round(radiusKm * 1000);
    return `${meters} m`;
  }
  const rounded = Number.isInteger(radiusKm) ? String(radiusKm) : radiusKm.toFixed(1);
  return `${rounded} km`;
}

export function areaKm2(radiusKm: number): string {
  const area = Math.PI * radiusKm * radiusKm;
  return area >= 10 ? area.toFixed(0) : area.toFixed(1);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function autonomyReviewLine(
  autonomy: QcConfig['autonomy'],
  threshold: number,
): string {
  if (autonomy === 'SHADOW') {
    return 'Shadow: every verdict waits for you';
  }
  if (autonomy === 'ASSIST') {
    return `Assist: asks you below ${threshold}% confidence`;
  }
  return `Autopilot: asks you below ${threshold}% confidence`;
}

export function auditReviewLines(audit: AuditConfig): string[] {
  if (!audit.enabled) return ['Audit mode is off'];
  const lines: string[] = [];
  if (audit.recordAudio) {
    const start =
      !audit.audioStartQuestionId || audit.audioStartQuestionId === 'start'
        ? 'from the start of the survey'
        : 'from a selected question';
    const mins = Math.round((audit.audioDurationSeconds ?? 900) / 60);
    lines.push(`Record audio ${start} for ${mins} minutes`);
  }
  if (audit.capturePicture) {
    const point = audit.pictureCapturePoint ?? audit.capturePoint;
    const label = CAPTURE_POINT_OPTIONS.find((o) => o.value === point)?.label.toLowerCase();
    lines.push(`Capture picture at ${label ?? 'survey start'}`);
  }
  if (audit.captureLocation) {
    const point = audit.locationCapturePoint ?? audit.capturePoint;
    const label = CAPTURE_POINT_OPTIONS.find((o) => o.value === point)?.label.toLowerCase();
    lines.push(`Capture location at ${label ?? 'survey start'}`);
  }
  if (lines.length === 0) lines.push('Audit mode is on, with no capture options enabled');
  return lines;
}

export function qcChecksLine(qc: QcConfig): string {
  const checks: string[] = [];
  if (qc.speedingEnabled) checks.push('speeding');
  if (qc.aiAnswerReviewEnabled) checks.push('AI answer review');
  if (qc.questionproSignalsEnabled) checks.push("QuestionPro's quality signals");
  return checks.length ? `Checks: ${checks.join(', ')}` : 'No checks enabled';
}
