export type IntegritySource = 'respondent-integrity' | 'custom';

export type CustomSecurityPlatform = 'redem' | 'other';

export type CustomIntegrityCheckId = 'ts' | 'oes' | 'chs' | 'gqs' | 'bas';

export type BelowPassAction = 'quality-fail' | 'record-only';

export type FailedCallAction = 'pass-and-flag' | 'quality-fail';

export interface CustomIntegrityCheck {
  id: CustomIntegrityCheckId;
  code: string;
  label: string;
  detail: string;
}

export const CUSTOM_INTEGRITY_CHECKS: CustomIntegrityCheck[] = [
  {
    id: 'ts',
    code: 'TS',
    label: 'Section timing',
    detail: 'Records how long each block takes. Each duration is sent as a timing check.',
  },
  {
    id: 'oes',
    code: 'OES',
    label: 'Open ends',
    detail:
      'Open-ended answers are sent with the question wording for duplicate detection, and the respondent’s overall language. Compare open ends with answers already seen on this survey.',
  },
  {
    id: 'chs',
    code: 'CHS',
    label: 'Coherence',
    detail: 'Analyzes the response to look for any signs for incoherence.',
  },
  {
    id: 'gqs',
    code: 'GQS',
    label: 'Matrix patterns',
    detail: 'On matrices with at least 7 rows, the answer pattern is analyzed to look for any patterns.',
  },
  {
    id: 'bas',
    code: 'BAS',
    label: 'Typing behaviour',
    detail: 'Keystrokes and pastes on open ends are recorded with a timestamp and sent scanned.',
  },
];

export const REDEM_ADD_RESPONDENT_URL = 'https://api.redem.io/v3/addRespondent';

/** Text questions whose answers can be sent as an open-end check. */
export const OPEN_END_QUESTION_TYPE_IDS = ['comment-box', 'single-row', 'email', 'contact'] as const;

/** Matrix question types that can be sent as a matrix-pattern check. */
export const MATRIX_QUESTION_TYPE_IDS = [
  'multi-point',
  'multi-select-matrix',
  'spreadsheet',
  'flex-matrix',
] as const;

/** Question types that never belong in a coherence check. */
export const COHERENCE_EXCLUDED_TYPE_IDS = [
  'presentation',
  'section-heading',
  'section-subheading',
  'captcha',
  ...OPEN_END_QUESTION_TYPE_IDS,
] as const;

export interface CustomIntegritySettings {
  platform: CustomSecurityPlatform;
  apiKey: string;
  otherName: string;
  otherEndpoint: string;
  otherHeader: string;
  passMark: number;
  checks: CustomIntegrityCheckId[];
  /** Block ids whose duration is sent. Null means every block on the survey. */
  timingBlockIds: string[] | null;
  /** Open-ended question ids whose answers are sent. Null means every open end. */
  openEndQuestionIds: string[] | null;
  /** Question ids included in the coherence check. Null means every eligible question. */
  coherenceQuestionIds: string[] | null;
  /** Matrix question ids included in the matrix-pattern check. Null means every matrix. */
  matrixQuestionIds: string[] | null;
  duplicateDetection: boolean;
  belowPass: BelowPassAction;
  failedCall: FailedCallAction;
}

export const DEFAULT_CUSTOM_INTEGRITY_SETTINGS: CustomIntegritySettings = {
  platform: 'redem',
  apiKey: '',
  otherName: '',
  otherEndpoint: '',
  otherHeader: 'api-key',
  passMark: 60,
  checks: ['ts', 'oes', 'chs', 'gqs', 'bas'],
  timingBlockIds: null,
  openEndQuestionIds: null,
  coherenceQuestionIds: null,
  matrixQuestionIds: null,
  duplicateDetection: true,
  belowPass: 'quality-fail',
  failedCall: 'pass-and-flag',
};

export function surveyIntegritySourceKey(surveyId: number): string {
  return `survey-integrity-source-${surveyId}`;
}

export function surveyCustomIntegrityKey(surveyId: number): string {
  return `survey-custom-integrity-${surveyId}`;
}

const CHECK_IDS = new Set(CUSTOM_INTEGRITY_CHECKS.map((check) => check.id));

function idList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
}

/** Null keeps every current id. A saved list keeps only ids that still exist. */
export function chosenIds(stored: string[] | null, available: readonly string[]): string[] {
  if (stored == null) return [...available];
  const allowed = new Set(available);
  return stored.filter((id) => allowed.has(id));
}

/** Extra picker rows for Custom integrity so selection, search, and truncation are demonstrable. */
export type IntegrityDemoQuestion = {
  id: string;
  code: string;
  text: string;
  meta?: string;
};

export const DEMO_OPEN_END_QUESTIONS: IntegrityDemoQuestion[] = [
  {
    id: 'demo-oes-1',
    code: 'OE2',
    text: 'In your own words, what would make you recommend this brand to a friend or colleague?',
  },
  {
    id: 'demo-oes-2',
    code: 'OE3',
    text: 'Describe the last time something went wrong with a product or service and how it was resolved.',
  },
  {
    id: 'demo-oes-3',
    code: 'OE4',
    text: 'What is the single most important improvement you would like to see in the next six months?',
  },
  {
    id: 'demo-oes-4',
    code: 'OE5',
    text: 'Tell us about a moment when customer support exceeded or fell short of your expectations.',
  },
  {
    id: 'demo-oes-5',
    code: 'OE6',
    text: 'If you could change one thing about how you contact companies today, what would it be and why?',
  },
  {
    id: 'demo-oes-6',
    code: 'OE7',
    text: 'Please share any other comments about your recent experience that we have not already covered.',
  },
  {
    id: 'demo-oes-7',
    code: 'OE8',
    text: 'Walking through your last purchase from start to finish, what felt smooth and what felt frustrating?',
  },
];

export const DEMO_COHERENCE_QUESTIONS: IntegrityDemoQuestion[] = [
  {
    id: 'demo-chs-1',
    code: 'C9',
    text: 'Which of these best describes how often you research a company before you buy from them?',
  },
  {
    id: 'demo-chs-2',
    code: 'C10',
    text: 'When you need help, which channel do you usually try first even if others are available?',
  },
  {
    id: 'demo-chs-3',
    code: 'C11',
    text: 'Which statement is closest to how you feel about sharing personal details with brands online?',
  },
  {
    id: 'demo-chs-4',
    code: 'C12',
    text: 'Compared with a year ago, how has your trust in digital customer service changed overall?',
  },
  {
    id: 'demo-chs-5',
    code: 'C13',
    text: 'Which of these factors matters most when you decide whether to stay with a provider long term?',
  },
  {
    id: 'demo-chs-6',
    code: 'C14',
    text: 'If two brands offered the same price, which of these differences would tip your choice?',
  },
];

export const DEMO_MATRIX_QUESTIONS: IntegrityDemoQuestion[] = [
  {
    id: 'demo-gqs-1',
    code: 'M2',
    text: 'How satisfied are you with each of the following aspects of your last interaction?',
    meta: '8 rows · Demo',
  },
  {
    id: 'demo-gqs-2',
    code: 'M3',
    text: 'Please rate how well each statement describes the brand you use most often.',
    meta: '7 rows · Demo',
  },
  {
    id: 'demo-gqs-3',
    code: 'M4',
    text: 'Thinking about value for money, how would you rate each of these product areas?',
    meta: '9 rows · Demo',
  },
  {
    id: 'demo-gqs-4',
    code: 'M5',
    text: 'How important is each of the following when you choose a new service provider?',
    meta: '7 rows · Demo',
  },
  {
    id: 'demo-gqs-5',
    code: 'M6',
    text: 'Rate your agreement with each statement about recent communications from the company.',
    meta: '8 rows · Demo',
  },
  {
    id: 'demo-gqs-6',
    code: 'M7',
    text: 'For each attribute below, how does this brand compare with the alternatives you considered?',
    meta: '7 rows · Demo',
  },
];

export function mergeIntegrityDemoQuestions<T extends { id: string }>(
  items: T[],
  demos: IntegrityDemoQuestion[],
  toItem: (demo: IntegrityDemoQuestion) => T,
): T[] {
  const existing = new Set(items.map((item) => item.id));
  return [...items, ...demos.filter((demo) => !existing.has(demo.id)).map(toItem)];
}

export function normalizeCustomIntegritySettings(value: unknown): CustomIntegritySettings {
  const fallback = DEFAULT_CUSTOM_INTEGRITY_SETTINGS;
  if (!value || typeof value !== 'object') return fallback;
  const source = value as Partial<CustomIntegritySettings>;
  const checks = Array.isArray(source.checks)
    ? source.checks.filter((id): id is CustomIntegrityCheckId => CHECK_IDS.has(id as CustomIntegrityCheckId))
    : fallback.checks;
  const passMark = Number(source.passMark);
  return {
    platform: source.platform === 'other' ? 'other' : 'redem',
    apiKey: typeof source.apiKey === 'string' ? source.apiKey : '',
    otherName: typeof source.otherName === 'string' ? source.otherName : '',
    otherEndpoint: typeof source.otherEndpoint === 'string' ? source.otherEndpoint : '',
    otherHeader:
      typeof source.otherHeader === 'string' && source.otherHeader.trim()
        ? source.otherHeader.trim()
        : fallback.otherHeader,
    passMark: Number.isFinite(passMark) ? Math.min(100, Math.max(0, Math.round(passMark))) : fallback.passMark,
    checks: checks.length > 0 ? checks : fallback.checks,
    timingBlockIds: idList(source.timingBlockIds),
    openEndQuestionIds: idList(source.openEndQuestionIds),
    coherenceQuestionIds: idList(source.coherenceQuestionIds),
    matrixQuestionIds: idList(source.matrixQuestionIds),
    duplicateDetection: source.duplicateDetection !== false,
    belowPass: source.belowPass === 'record-only' ? 'record-only' : 'quality-fail',
    failedCall: source.failedCall === 'quality-fail' ? 'quality-fail' : 'pass-and-flag',
  };
}
