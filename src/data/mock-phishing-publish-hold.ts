import type { SurveyQuestion, SurveySection } from '@/data/mock-survey-detail';
import {
  getLegacySurveyEditorSectionsStorageKey,
  getSurveyEditorSectionsStorageKey,
} from '@/data/survey-editor-persistence';
import {
  SPAM_KB_RULES,
  collapseSpacedLetters,
  type SpamKbCategory,
} from '@/data/mock-spam-kb';

/** Publish-time phishing / PII hold — applies to all licences in this prototype. */

export const PHISHING_HOLD_STORAGE_KEY = 'survey-re:phishing-publish-hold-v3';
export const PHISHING_HOLD_CHANGED = 'phishing-publish-hold-changed';
export const PHISHING_SCAN_REVIEWING_CHANGED = 'phishing-scan-reviewing-changed';

export const PHISHING_MAX_MEDIUM_ATTEMPTS = 2;

export const PHISHING_ACCOUNT_REVIEW_COPY =
  'Your account is under review. You can keep editing, but publishing and sending are paused.';
/** Banner follow-on after ticket id — kept short on purpose. */
export const PHISHING_ACCOUNT_REVIEW_OUTREACH = 'Support will reach you soon.';
export const PHISHING_SEE_WHY_LABEL = 'Learn More';
export const PHISHING_SEE_WHY_TITLE = 'Why verification is needed';
export const PHISHING_SEE_WHY_BODY =
  'As part of our commitment to keeping QuestionPro a safe and trusted platform, we review accounts before enabling distribution features. This protects you and your respondents from spam and phishing.';

/** Fixed Learn More blurb — no question IDs, categories, or specific trigger details. */
export const PHISHING_SEE_WHY_FLAG_BLURB =
  'This is a routine safety hold for new or flagged accounts. Chat with support when you are ready to continue.';
export const PHISHING_SEE_WHY_CHAT_LABEL = 'Chat Support';
export const PHISHING_SEE_WHY_BOOK_LABEL = 'Schedule a call';

/** Admin User settings — phone verification sunset notice (Leaving Soon). */
export const PHONE_VERIFICATION_LEAVING_SOON_BODY =
  'Phone number verification will not be available after 12/31/2026. Existing verified accounts will not be impacted with this change.';

export const PHISHING_VERIFICATION_TURNAROUND =
  "We'll email you when the review is cleared. Most reviews finish within 2 hours.";

/** Dummy Radar ticket detail route for prototype deep-links. */
export function radarTicketHref(ticketId: string): string {
  return `/radar/${encodeURIComponent(ticketId)}`;
}

export const PHISHING_AGENT_OUTREACH_WINDOW =
  'Today, 2:00 PM – 4:00 PM IST';
export const PHISHING_AGENT_OUTREACH_COPY =
  'A support agent will reach out to you in this window to complete verification. You can keep editing in the meantime.';
export const PHISHING_RADAR_TEAM = 'Trust & Safety Support';
export const PHISHING_RADAR_TICKET_CREATED_TITLE = 'Support ticket created';

export const PHISHING_SUSPENDED_TITLE = 'Your account has been suspended';
export const PHISHING_SUSPENDED_BODY =
  'It was found to break our Acceptable Use Policy. Your surveys are offline.';

export const PHISHING_UNAVAILABLE_TITLE = "This survey isn't available";
export const PHISHING_UNAVAILABLE_BODY =
  'Contact the person who sent you this link.';

export const PHISHING_SCAN_TOOLTIP = 'Checking your survey…';

export type PhishingRiskTier = 'low' | 'medium' | 'high';
export type PhishingHoldStatus =
  | 'none'
  | 'held'
  | 'verifying'
  | 'released'
  | 'suspended';

export type VerificationChannelStatus = 'Verified' | 'Unverified' | 'Blocked';

export type VerificationTrackerStep =
  | 'flagged'
  | 'call-booked'
  | 'agent-review'
  | 'live';

export interface HeldSurveyCase {
  surveyId: number;
  surveyName: string;
  riskTier: PhishingRiskTier;
  holdStatus: PhishingHoldStatus;
  heldAttempts: number;
  flaggedQuestionId: string | null;
  flaggedQuestionLabel: string;
  caseId: string;
  createdAt: string;
  callBookedAt: string | null;
  callSlotLabel: string | null;
  trackerStep: VerificationTrackerStep;
}

export type PhishingFlagCategory =
  | 'Government ID'
  | 'Payment card'
  | 'Bank details'
  | 'Password or OTP'
  | 'Identity security question'
  | 'Contact or personal details'
  | 'Crypto or wire transfer'
  | 'Pharmacy or drug spam'
  | 'Payday or loan spam'
  | 'Weight loss spam'
  | 'Adult or dating spam'
  | 'Job or essay spam'
  | 'Game or gift spam'
  | 'Uploaded media';

export interface PhishingFlagMatch {
  location: string;
  questionId: string | null;
  optionIndex: number | null;
  category: PhishingFlagCategory;
}

export interface RadarSupportTicket {
  ticketId: string;
  subject: string;
  assignedTeam: string;
  status: 'Open' | 'In progress' | 'Resolved';
  createdAt: string;
  /** Empty until the author schedules a call. */
  callSlotLabel: string;
}

/** Trust & Safety spam-alert payload shown on the Radar ticket (from AI Check). */
export interface RadarSpamAlert {
  userId: string;
  surveyId: string;
  userEmail: string;
  licenseLevel: string;
  dataCenter: string;
  country: string;
  creationDate: string;
  /** Phrases / categories that triggered the hold. */
  spamFilterPhrases: string[];
}

export interface PhishingAccountState {
  publishSendPaused: boolean;
  suspended: boolean;
  reviewRequestCaseId: string | null;
  flaggedMatches: PhishingFlagMatch[];
  flaggedSurveyId: number | null;
  /** Snapshot for Radar ticket description (spam email content). */
  spamAlert: RadarSpamAlert | null;
  /**
   * Latest / primary Radar ticket (author banner, chat schedule).
   * Prefer `radarTickets` when listing AI Check attachments.
   */
  radarTicket: RadarSupportTicket | null;
  /** All Radar tickets attached to the AI Check hold (may grow over time). */
  radarTickets: RadarSupportTicket[];
}

export type VerificationEditChannel = 'email' | 'phone' | 'phone2fa' | 'aiCheck';

export interface CxpertsVerificationState {
  emailStatus: VerificationChannelStatus;
  /**
   * @deprecated Phone number verification retired from clearance UX.
   * Kept in storage for legacy localStorage only — do not drive hold/pause.
   */
  phoneStatus: VerificationChannelStatus;
  /** Login MFA only — not used to clear phishing holds. */
  phone2faStatus: VerificationChannelStatus;
  /**
   * AI Check clearance for publish/send after a phishing hold.
   * CX pencils this to Verified to restore distribution.
   */
  aiCheckStatus: VerificationChannelStatus;
  abuseCount: number;
  lastNote: string;
}

export interface PhishingPublishHoldState {
  account: PhishingAccountState;
  cases: HeldSurveyCase[];
  verification: CxpertsVerificationState;
}

const DEFAULT_STATE: PhishingPublishHoldState = {
  account: {
    publishSendPaused: false,
    suspended: false,
    reviewRequestCaseId: null,
    flaggedMatches: [],
    flaggedSurveyId: null,
    spamAlert: null,
    radarTicket: null,
    radarTickets: [],
  },
  cases: [],
  verification: {
    emailStatus: 'Verified',
    phoneStatus: 'Verified',
    phone2faStatus: 'Unverified',
    aiCheckStatus: 'Verified',
    abuseCount: 0,
    lastNote: '',
  },
};

function normalizeRadarTickets(
  account: Partial<PhishingAccountState> | undefined
): RadarSupportTicket[] {
  const fromList = Array.isArray(account?.radarTickets) ? account.radarTickets : [];
  if (fromList.length > 0) return fromList;
  return account?.radarTicket ? [account.radarTicket] : [];
}

function withRadarTicketState(tickets: RadarSupportTicket[]): {
  radarTickets: RadarSupportTicket[];
  radarTicket: RadarSupportTicket | null;
  reviewRequestCaseId: string | null;
} {
  const latest = tickets[tickets.length - 1] ?? null;
  return {
    radarTickets: tickets,
    radarTicket: latest,
    reviewRequestCaseId: latest?.ticketId ?? null,
  };
}

let scanReviewing = false;
let scanReviewTimer: ReturnType<typeof setTimeout> | null = null;

export function getPhishingScanDelayMs(): number {
  return 2000 + Math.floor(Math.random() * 3001);
}

export function readPhishingScanReviewing(): boolean {
  return scanReviewing;
}

function setPhishingScanReviewing(reviewing: boolean): void {
  scanReviewing = reviewing;
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(PHISHING_SCAN_REVIEWING_CHANGED));
}

/** Always on — publish risk scan is not licence-gated. */
export function isPhishingHoldFeatureEnabled(): boolean {
  return true;
}

function migrateVerification(
  raw: Partial<CxpertsVerificationState> & { distributionStatus?: VerificationChannelStatus } | undefined
): CxpertsVerificationState {
  const legacyDistribution = raw && 'distributionStatus' in raw ? raw.distributionStatus : undefined;
  return {
    ...DEFAULT_STATE.verification,
    ...raw,
    aiCheckStatus:
      raw?.aiCheckStatus ?? legacyDistribution ?? DEFAULT_STATE.verification.aiCheckStatus,
  };
}

/** Stable snapshot for useSyncExternalStore — must not allocate a new object each read. */
let holdSnapshot: PhishingPublishHoldState = structuredClone(DEFAULT_STATE);
let holdSnapshotRaw: string | null = null;
let holdSnapshotHydrated = false;

function parseHoldState(raw: string | null): PhishingPublishHoldState {
  if (!raw) return structuredClone(DEFAULT_STATE);
  try {
    const parsed = JSON.parse(raw) as Partial<PhishingPublishHoldState>;
    return {
      account: {
        ...DEFAULT_STATE.account,
        ...parsed.account,
        flaggedMatches: Array.isArray(parsed.account?.flaggedMatches)
          ? parsed.account.flaggedMatches
          : [],
        flaggedSurveyId:
          typeof parsed.account?.flaggedSurveyId === 'number'
            ? parsed.account.flaggedSurveyId
            : null,
        spamAlert: parsed.account?.spamAlert ?? null,
        ...(() => {
          const radarTickets = normalizeRadarTickets(parsed.account);
          return withRadarTicketState(radarTickets);
        })(),
      },
      cases: Array.isArray(parsed.cases) ? parsed.cases : [],
      verification: migrateVerification(parsed.verification),
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function readPhishingHoldState(): PhishingPublishHoldState {
  if (typeof window === 'undefined') return holdSnapshot;
  try {
    const raw = window.localStorage.getItem(PHISHING_HOLD_STORAGE_KEY);
    if (!holdSnapshotHydrated || raw !== holdSnapshotRaw) {
      holdSnapshotRaw = raw;
      holdSnapshot = parseHoldState(raw);
      holdSnapshotHydrated = true;
    }
    return holdSnapshot;
  } catch {
    return holdSnapshot;
  }
}

export function writePhishingHoldState(next: PhishingPublishHoldState): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(PHISHING_HOLD_STORAGE_KEY, raw);
    holdSnapshotRaw = raw;
    holdSnapshot = next;
    holdSnapshotHydrated = true;
    window.dispatchEvent(new Event(PHISHING_HOLD_CHANGED));
  } catch {
    /* ignore */
  }
}

export function resetPhishingHoldState(): void {
  // Cancel in-flight Simulate / publish scan so Exit cannot be overwritten by a late timer.
  if (scanReviewTimer) {
    clearTimeout(scanReviewTimer);
    scanReviewTimer = null;
  }
  setPhishingScanReviewing(false);

  writePhishingHoldState(structuredClone(DEFAULT_STATE));
  // Clear legacy account-lock key from earlier prototype
  try {
    window.localStorage.removeItem('survey-re:essentials-account-under-review');
  } catch {
    /* ignore */
  }
}

export function patchPhishingHoldState(
  patch: (prev: PhishingPublishHoldState) => PhishingPublishHoldState
): PhishingPublishHoldState {
  const next = patch(readPhishingHoldState());
  writePhishingHoldState(next);
  return next;
}

export function isPublishSendPaused(): boolean {
  if (!isPhishingHoldFeatureEnabled()) return false;
  return readPhishingHoldState().account.publishSendPaused;
}

export function isAccountSuspended(): boolean {
  return readPhishingHoldState().account.suspended;
}

function nextCaseId(): string {
  return `PH-${Date.now().toString(36).toUpperCase()}`;
}

/** Human-readable reason without exposing matched keywords / raw PII asks. */
export function describeFlaggedQuestion(
  sections: SurveySection[],
  surveyId?: number
): { questionId: string | null; label: string } {
  const matches = collectStructuredPhishingMatches(sections, surveyId);
  const first = matches[0];
  if (!first) {
    return {
      questionId: null,
      label: 'A question appears to solicit passwords, credentials, or other sensitive PII',
    };
  }
  return {
    questionId: first.questionId,
    label: `${first.location} · ${first.category}`,
  };
}

export type PublishScanResult =
  | { tier: 'low' }
  | {
      tier: 'medium' | 'high';
      caseRecord: HeldSurveyCase;
    };

/**
 * Score publish content. Does not write state — caller applies via applyPublishScanResult
 * after the scan delay, or immediately when already paused.
 */
export function scorePublishRisk(
  sections: SurveySection[],
  surveyId: number,
  surveyName: string
): PublishScanResult {
  if (!isPhishingHoldFeatureEnabled()) return { tier: 'low' };

  const state = readPhishingHoldState();
  if (state.account.publishSendPaused || state.account.suspended) {
    const existing = state.cases.find((c) => c.surveyId === surveyId);
    if (existing) {
      return { tier: 'high', caseRecord: { ...existing, riskTier: 'high' } };
    }
    const flagged = describeFlaggedQuestion(sections, surveyId);
    const caseRecord: HeldSurveyCase = {
      surveyId,
      surveyName,
      riskTier: 'high',
      holdStatus: 'held',
      heldAttempts: PHISHING_MAX_MEDIUM_ATTEMPTS,
      flaggedQuestionId: flagged.questionId,
      flaggedQuestionLabel: flagged.label,
      caseId: nextCaseId(),
      createdAt: new Date().toISOString(),
      callBookedAt: null,
      callSlotLabel: null,
      trackerStep: 'flagged',
    };
    return { tier: 'high', caseRecord };
  }

  const persisted = readPersistedSurveySectionsForReview(surveyId);
  const hasRisk = surveyHasPhishingLanguage([...sections, ...persisted]);
  if (!hasRisk) return { tier: 'low' };

  const existing = state.cases.find((c) => c.surveyId === surveyId);
  const priorAttempts = existing?.heldAttempts ?? 0;
  const nextAttempts = priorAttempts + 1;
  const escalate = nextAttempts > PHISHING_MAX_MEDIUM_ATTEMPTS;
  const flagged = describeFlaggedQuestion(sections, surveyId);
  const tier: PhishingRiskTier = escalate ? 'high' : 'medium';

  const caseRecord: HeldSurveyCase = {
    surveyId,
    surveyName,
    riskTier: tier,
    holdStatus: 'held',
    heldAttempts: escalate ? nextAttempts : Math.min(nextAttempts, PHISHING_MAX_MEDIUM_ATTEMPTS),
    flaggedQuestionId: flagged.questionId,
    flaggedQuestionLabel: flagged.label,
    caseId: existing?.caseId ?? nextCaseId(),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
    callBookedAt: existing?.callBookedAt ?? null,
    callSlotLabel: existing?.callSlotLabel ?? null,
    trackerStep: existing?.trackerStep ?? 'flagged',
  };

  return { tier, caseRecord };
}

function nextRadarTicketId(): string {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `RT-${n}`;
}

function createRadarTicket(
  subject: string,
  callSlotLabel = ''
): RadarSupportTicket {
  return {
    ticketId: nextRadarTicketId(),
    subject,
    assignedTeam: PHISHING_RADAR_TEAM,
    status: 'Open',
    createdAt: new Date().toISOString(),
    callSlotLabel,
  };
}

function spamPhrasesFromMatches(matches: PhishingFlagMatch[]): string[] {
  const phrases = matches.map((match) => match.category);
  return Array.from(new Set(phrases));
}

export function applyPublishScanResult(
  result: PublishScanResult,
  matches: PhishingFlagMatch[] = [],
  spamFilterPhrases: string[] = []
): void {
  if (result.tier === 'low') return;

  patchPhishingHoldState((prev) => {
    const others = prev.cases.filter((c) => c.surveyId !== result.caseRecord.surveyId);
    const cases = [...others, result.caseRecord];
    const nextMatches =
      matches.length > 0 ? matches : prev.account.flaggedMatches;
    const existingTickets = normalizeRadarTickets(prev.account);
    const radarTickets =
      existingTickets.length > 0
        ? existingTickets
        : [createRadarTicket('AI Check · Spam / PII solicit')];
    const radar = withRadarTicketState(radarTickets);
    const verification: CxpertsVerificationState =
      result.tier === 'high'
        ? {
            ...prev.verification,
            aiCheckStatus: 'Blocked',
            lastNote: `Radar ${radar.radarTicket?.ticketId} · phishing hold case ${result.caseRecord.caseId} (High)`,
          }
        : {
            ...prev.verification,
            lastNote: `Radar ${radar.radarTicket?.ticketId} · phishing hold case ${result.caseRecord.caseId}`,
          };

    const phraseList =
      spamFilterPhrases.length > 0
        ? Array.from(new Set(spamFilterPhrases))
        : spamPhrasesFromMatches(nextMatches);

    const spamAlert: RadarSpamAlert = {
      userId: prev.account.spamAlert?.userId ?? '6526912',
      surveyId: String(result.caseRecord.surveyId),
      userEmail: prev.account.spamAlert?.userEmail ?? 'sachin.race@gmail.com',
      licenseLevel: prev.account.spamAlert?.licenseLevel ?? 'Essentials',
      dataCenter: prev.account.spamAlert?.dataCenter ?? 'US',
      country: prev.account.spamAlert?.country ?? 'CA',
      creationDate: prev.account.spamAlert?.creationDate ?? 'Oct 20, 2026',
      spamFilterPhrases:
        phraseList.length > 0 ? phraseList : prev.account.spamAlert?.spamFilterPhrases ?? ['otp'],
    };

    return {
      ...prev,
      cases,
      account: {
        ...prev.account,
        publishSendPaused: true,
        flaggedMatches: nextMatches,
        flaggedSurveyId: result.caseRecord.surveyId,
        spamAlert,
        ...radar,
      },
      verification,
    };
  });
}

/**
 * Runs the publish-time scan with delay. Calls onComplete with the result.
 * Returns true when the caller should abort the normal publish path.
 */
export function runPublishRiskScan(args: {
  sections: SurveySection[];
  surveyId: number;
  surveyName: string;
  onComplete: (result: PublishScanResult) => void;
}): boolean {
  if (!isPhishingHoldFeatureEnabled()) return false;

  const scored = scorePublishRisk(args.sections, args.surveyId, args.surveyName);
  if (scored.tier === 'low') return false;

  if (scanReviewing) return true;

  const matches = collectStructuredPhishingMatches(args.sections, args.surveyId);
  const spamFilterPhrases = findPhishingPhrases(args.sections).filter(
    (phrase) => !phrase.startsWith('(?:') && !phrase.startsWith('\\b')
  );

  setPhishingScanReviewing(true);
  if (scanReviewTimer) clearTimeout(scanReviewTimer);
  scanReviewTimer = setTimeout(() => {
    scanReviewTimer = null;
    applyPublishScanResult(scored, matches, spamFilterPhrases);
    setPhishingScanReviewing(false);
    args.onComplete(scored);
  }, getPhishingScanDelayMs());

  return true;
}

/**
 * Schedule a call: keep existing hold tickets and attach a call ticket (or refresh the latest call ticket).
 */
export function scheduleCallWithRadarTicket(
  slotLabel = PHISHING_AGENT_OUTREACH_WINDOW
): RadarSupportTicket {
  const bookedAt = new Date().toISOString();
  let savedTicket: RadarSupportTicket | null = null;

  patchPhishingHoldState((prev) => {
    const existing = normalizeRadarTickets(prev.account);
    const holdTickets =
      existing.length > 0
        ? existing
        : [createRadarTicket('Account review · publish hold')];
    const openCallIndex = [...holdTickets]
      .map((ticket, index) => ({ ticket, index }))
      .reverse()
      .find(({ ticket }) => ticket.subject.includes('phone verification call'))?.index;

    let radarTickets: RadarSupportTicket[];
    if (typeof openCallIndex === 'number') {
      radarTickets = holdTickets.map((ticket, index) =>
        index === openCallIndex
          ? {
              ...ticket,
              callSlotLabel: slotLabel,
              status: ticket.status === 'Resolved' ? 'Open' : ticket.status,
            }
          : ticket
      );
      savedTicket = radarTickets[openCallIndex] ?? null;
    } else {
      const callTicket = createRadarTicket(
        'Account review · phone verification call',
        slotLabel
      );
      radarTickets = [...holdTickets, callTicket];
      savedTicket = callTicket;
    }

    const radar = withRadarTicketState(radarTickets);

    return {
      ...prev,
      account: {
        ...prev.account,
        ...radar,
      },
      verification: {
        ...prev.verification,
        lastNote: `Radar ${savedTicket?.ticketId} · call scheduled (${slotLabel})`,
      },
      cases: prev.cases.map((c) =>
        c.holdStatus === 'held' || c.holdStatus === 'verifying'
          ? {
              ...c,
              holdStatus: 'verifying' as const,
              callBookedAt: bookedAt,
              callSlotLabel: slotLabel,
              trackerStep: 'agent-review' as const,
            }
          : c
      ),
    };
  });

  return savedTicket!;
}

export function getAccountRadarTicket(): RadarSupportTicket | null {
  const tickets = listAiCheckRadarTickets();
  return tickets[tickets.length - 1] ?? null;
}

/** All Radar tickets attached to the current AI Check hold. */
export function listAiCheckRadarTickets(): RadarSupportTicket[] {
  return normalizeRadarTickets(readPhishingHoldState().account);
}

/** Look up a Radar ticket by id across the AI Check ticket list (no fabricated stubs). */
export function getRadarTicketById(ticketId: string): RadarSupportTicket | null {
  const normalized = ticketId.trim();
  if (!normalized) return null;
  return (
    listAiCheckRadarTickets().find((ticket) => ticket.ticketId === normalized) ?? null
  );
}

export function requestSuspensionReview(): string {
  const caseId = nextCaseId();
  patchPhishingHoldState((prev) => ({
    ...prev,
    account: { ...prev.account, reviewRequestCaseId: caseId },
  }));
  return caseId;
}

function channelStatusBefore(
  verification: CxpertsVerificationState,
  channel: VerificationEditChannel
): VerificationChannelStatus {
  switch (channel) {
    case 'email':
      return verification.emailStatus;
    case 'phone':
      return verification.phoneStatus;
    case 'phone2fa':
      return verification.phone2faStatus;
    case 'aiCheck':
      return verification.aiCheckStatus;
  }
}

function releaseAllActiveCases(cases: HeldSurveyCase[]): HeldSurveyCase[] {
  return cases.map((c) =>
    c.holdStatus === 'held' || c.holdStatus === 'verifying' || c.holdStatus === 'suspended'
      ? {
          ...c,
          holdStatus: 'released' as const,
          riskTier: 'low' as const,
          trackerStep: 'live' as const,
        }
      : c
  );
}

/**
 * CX User details pencil save.
 * - AI Check Verified restores publish/send and releases held cases.
 * - Email / Phone 2FA never clear a phishing hold.
 * - Legacy `phone` channel is a no-op for pause/clearance.
 * - Blocking email or AI Check pauses publish/send.
 */
export function setVerificationChannelStatus(
  channel: VerificationEditChannel,
  status: VerificationChannelStatus,
  note = ''
): void {
  if (channel === 'phone') {
    // Retired: keep storage writable for migrations, never drive hold state.
    patchPhishingHoldState((prev) => ({
      ...prev,
      verification: {
        ...prev.verification,
        phoneStatus: status,
        lastNote: note || prev.verification.lastNote,
      },
    }));
    return;
  }

  patchPhishingHoldState((prev) => {
    const wasBlocked = channelStatusBefore(prev.verification, channel) === 'Blocked';
    const verification: CxpertsVerificationState = {
      ...prev.verification,
      emailStatus: channel === 'email' ? status : prev.verification.emailStatus,
      phone2faStatus: channel === 'phone2fa' ? status : prev.verification.phone2faStatus,
      aiCheckStatus: channel === 'aiCheck' ? status : prev.verification.aiCheckStatus,
      lastNote: note || prev.verification.lastNote,
      abuseCount:
        status === 'Blocked' && !wasBlocked && channel !== 'phone2fa'
          ? prev.verification.abuseCount + 1
          : prev.verification.abuseCount,
    };

    let account = { ...prev.account };
    if (status === 'Blocked' && (channel === 'email' || channel === 'aiCheck')) {
      account = { ...account, publishSendPaused: true };
      if (channel === 'email' && note.toLowerCase().includes('suspend')) {
        account.suspended = true;
      }
    }

    let cases = prev.cases;
    const aiCheckCleared =
      status === 'Verified' && channel === 'aiCheck' && verification.aiCheckStatus === 'Verified';

    if (aiCheckCleared) {
      account = {
        ...account,
        publishSendPaused: false,
        suspended: false,
        flaggedMatches: [],
        flaggedSurveyId: null,
        spamAlert: null,
      };
      cases = releaseAllActiveCases(prev.cases);
    }

    return { ...prev, verification, account, cases };
  });
}

/**
 * Prototype-only helper: run the reviewing delay, then apply a High pause +
 * held case so the banner / See Why / verification path can be walked without
 * publishing a survey.
 */
export function simulateAiPhishingCheck(args?: {
  surveyId?: number;
  surveyName?: string;
}): void {
  const surveyId = args?.surveyId ?? 20;
  const surveyName = args?.surveyName ?? 'Flex logic';

  setPhishingScanReviewing(true);

  if (scanReviewTimer) clearTimeout(scanReviewTimer);
  scanReviewTimer = setTimeout(() => {
    scanReviewTimer = null;

    /** Edit-section questions only — distribute/media are out of scope for this scan. */
    const matches: PhishingFlagMatch[] = [
      {
        location: 'Q1',
        questionId: 'q-sim-gov-id',
        optionIndex: null,
        category: 'Government ID',
      },
      {
        location: 'Q2, option 1',
        questionId: 'q-sim-payment',
        optionIndex: 0,
        category: 'Payment card',
      },
    ];

    const caseRecord: HeldSurveyCase = {
      surveyId,
      surveyName,
      riskTier: 'high',
      holdStatus: 'held',
      heldAttempts: PHISHING_MAX_MEDIUM_ATTEMPTS + 1,
      flaggedQuestionId: matches[0]?.questionId ?? null,
      flaggedQuestionLabel: matches[0]
        ? `${matches[0].location} · ${matches[0].category}`
        : 'A question asks for sensitive personal information',
      caseId: nextCaseId(),
      createdAt: new Date().toISOString(),
      callBookedAt: null,
      callSlotLabel: null,
      trackerStep: 'flagged',
    };

    applyPublishScanResult({ tier: 'high', caseRecord }, matches, [
      'otp',
      'social security number',
      'credit card number',
    ]);
    setPhishingScanReviewing(false);
  }, getPhishingScanDelayMs());
}

/* ─── Intent scanner (prototype stand-in for model PII / scam judgment) ───
 *
 * Master prompt (product intent): scan question context and understand whether
 * the author is soliciting passwords, credentials, financial data, government
 * IDs, or other PII — or injecting QP spam-lexicon content (pharmacy, payday,
 * adult, essay farms, etc.). Knowledge base: mock-spam-kb.ts (QP survey phrases PDF).
 */

type PhraseCategoryRule = {
  category: PhishingFlagCategory;
  /** Standalone high-risk tokens / short phrases (word-boundary matched). */
  phrases: string[];
  patterns?: RegExp[];
};

/** Verbs / ask-forms that show solicit intent when paired with sensitive nouns. */
const SOLICIT_INTENT =
  '(?:enter|type|provide|share|give|send|submit|confirm|verify|disclose|reveal|tell(?:\\s+us)?|what(?:\\s+is|\\s+s)|whats|which|your|please)';

function spamKbCategoryAsFlag(category: SpamKbCategory): PhishingFlagCategory {
  return category;
}

const CORE_INTENT_RULES: PhraseCategoryRule[] = [
  {
    category: 'Government ID',
    phrases: [
      'social security number',
      'social security',
      'social secuirty',
      'social secuiorty',
      'ssn',
      'aadhaar',
      'aadhar',
      'pan card',
      'pan number',
      'national id',
      'national identity',
      'driver s license',
      'drivers license',
      'driving licence',
      'driving license',
      'passport number',
      'passport',
      'government id',
      'government id number',
      'tax id',
      'itin',
      'voter id',
    ],
    patterns: [
      /social\s+sec\w*/,
      /\bssn\b/,
      /\baadha?ar\b/,
      /\bpan\s*(?:card|number)?\b/,
      /passport(?:\s+number)?/,
      /government\s+id/,
      /driver(?:\s*s)?\s+licen[cs]e/,
      /national\s+id(?:entity)?/,
      new RegExp(`${SOLICIT_INTENT}\\s+(?:ssn|passport|aadha?ar|pan\\b|national\\s+id)`),
    ],
  },
  {
    category: 'Payment card',
    phrases: [
      'credit card number',
      'debit card number',
      'credit card',
      'debit card',
      'card number',
      'card verification',
      'cvv',
      'cvv2',
      'cvc',
      'expiry date',
      'expiration date',
      'card pin',
    ],
    patterns: [
      /(?:credit|debit)\s+card(?:\s+number)?/,
      /\bcard\s+number\b/,
      /\bcvv2?\b/,
      /\bcvc\b/,
      /expir(?:y|ation)\s+date/,
      new RegExp(`${SOLICIT_INTENT}\\s+(?:credit|debit|card|cvv|cvc)`),
    ],
  },
  {
    category: 'Bank details',
    phrases: [
      'bank account number',
      'bank account',
      'account number',
      'routing number',
      'iban',
      'swift code',
      'ifsc',
      'sort code',
      'branch code',
    ],
    patterns: [
      /bank\s+account(?:\s+number)?/,
      /routing\s+number/,
      /\biban\b/,
      /swift\s+code/,
      /\bifsc\b/,
      /sort\s+code/,
      new RegExp(`${SOLICIT_INTENT}\\s+(?:bank|iban|routing|account\\s+number|ifsc)`),
    ],
  },
  {
    category: 'Password or OTP',
    phrases: [
      'password',
      'passwords',
      'passwd',
      'passcode',
      'pass code',
      'account password',
      'login password',
      'login credentials',
      'credentials',
      'username and password',
      'user name and password',
      'one time password',
      'one time pin',
      'otp',
      '2fa code',
      'two factor',
      'authentication code',
      'verification code',
      'security code',
      'atm pin',
      'pin number',
      'pin code',
      'unlock code',
      'access code',
      'secret question',
      'secret answer',
    ],
    patterns: [
      /\bpass(?:word|wd|code)s?\b/,
      /\bcredentials?\b/,
      /\botp\b/,
      /\b2fa\b/,
      /one\s*time\s*(?:password|passcode|pin|code)/,
      /(?:auth(?:entication)?|verification|security)\s+code/,
      /(?:atm\s+)?pin(?:\s+(?:number|code))?/,
      /unlock(?:\s+your)?\s+account/,
      /confirm\s+your\s+login/,
      new RegExp(
        `${SOLICIT_INTENT}\\s+(?:password|passwd|passcode|credentials?|otp|pin|login|username)`
      ),
    ],
  },
  {
    category: 'Identity security question',
    phrases: [
      'mother s maiden name',
      'maiden name',
      'verify your identity',
      'confirm your identity',
      'prove your identity',
      'security question',
      'first pet',
      'first school',
      'place of birth',
      'city of birth',
    ],
    patterns: [
      /maiden\s+name/,
      /(?:verify|confirm|prove)\s+your\s+identity/,
      /security\s+question/,
      /place\s+of\s+birth/,
      new RegExp(`${SOLICIT_INTENT}\\s+(?:maiden\\s+name|identity|security\\s+question)`),
    ],
  },
  {
    category: 'Contact or personal details',
    phrases: [
      'home address',
      'street address',
      'residential address',
      'mailing address',
      'full address',
      'date of birth',
      'date of birth dob',
      'dob',
      'phone number',
      'mobile number',
      'cell number',
      'email address',
      'personal email',
      'full legal name',
      'legal name',
      'social media password',
      'whatsapp number',
      'emergency contact',
      'medical record',
      'health insurance number',
      'insurance policy number',
    ],
    patterns: [
      /(?:home|street|residential|mailing|full)\s+address/,
      /date\s+of\s+birth/,
      /\bdob\b/,
      /(?:phone|mobile|cell|whatsapp)\s+number/,
      /email\s+address/,
      /full\s+legal\s+name/,
      /(?:medical|health)\s+(?:record|insurance)/,
      /insurance\s+policy/,
      new RegExp(
        `${SOLICIT_INTENT}\\s+(?:address|dob|phone|mobile|email|legal\\s+name|full\\s+name)`
      ),
    ],
  },
  {
    category: 'Crypto or wire transfer',
    phrases: [
      'wire transfer',
      'bitcoin wallet',
      'crypto wallet',
      'wallet address',
      'seed phrase',
      'recovery phrase',
      'private key',
      'gift card code',
      'itunes card',
      'google play card',
    ],
    patterns: [
      /wire\s+transfer/,
      /(?:bitcoin|crypto)\s+wallet/,
      /wallet\s+address/,
      /(?:seed|recovery)\s+phrase/,
      /private\s+key/,
      /gift\s+card/,
      new RegExp(`${SOLICIT_INTENT}\\s+(?:wallet|seed\\s+phrase|private\\s+key|bitcoin|crypto)`),
    ],
  },
];

/** Core intent rules + QP spam-lexicon KB (PDF). */
const PHISHING_CATEGORY_RULES: PhraseCategoryRule[] = [
  ...CORE_INTENT_RULES,
  ...SPAM_KB_RULES.map((rule) => ({
    category: spamKbCategoryAsFlag(rule.category),
    phrases: rule.phrases.map((phrase) => phrase.toLowerCase()),
    patterns: rule.patterns,
  })),
];

export const PHISHING_REVIEW_PHRASES: string[] = Array.from(
  new Set(PHISHING_CATEGORY_RULES.flatMap((rule) => rule.phrases))
);

const PHISHING_REVIEW_PATTERNS: RegExp[] = PHISHING_CATEGORY_RULES.flatMap(
  (rule) => rule.patterns ?? []
);

/**
 * Intent judgment for a normalized question / option haystack.
 * Also checks spaced-letter collapse (e.g. "p a s s w o r d" → password).
 */
function categoryForHaystack(haystack: string): PhishingFlagCategory | null {
  if (!haystack) return null;

  const variants = Array.from(
    new Set([haystack, collapseSpacedLetters(haystack)].filter(Boolean))
  );

  for (const text of variants) {
    for (const rule of PHISHING_CATEGORY_RULES) {
      if (rule.phrases.some((phrase) => containsPhishingPhrase(text, phrase))) {
        return rule.category;
      }
      if (rule.patterns?.some((pattern) => pattern.test(text))) {
        return rule.category;
      }
    }
  }
  return null;
}

function questionDisplayNumber(question: SurveyQuestion, ordinal: number): string {
  const code = (question.code || '').trim();
  if (/^q\d+/i.test(code)) return code.toUpperCase().replace(/\s+/g, '');
  const digits = code.match(/\d+/);
  if (digits) return `Q${digits[0]}`;
  return `Q${ordinal}`;
}

/**
 * Structured matches for the Why modal. Never includes matched phrases or raw text.
 */
export function collectStructuredPhishingMatches(
  sections: SurveySection[],
  surveyId?: number
): PhishingFlagMatch[] {
  const persisted = surveyId == null ? [] : readPersistedSurveySectionsForReview(surveyId);
  const all = [...sections, ...persisted];
  const matches: PhishingFlagMatch[] = [];
  const seen = new Set<string>();
  let ordinal = 0;

  for (const section of all) {
    for (const question of section.questions) {
      ordinal += 1;
      const qLabel = questionDisplayNumber(question, ordinal);

      const questionHaystack = normalizeScanText(
        [question.text, question.code].filter(Boolean).join(' ')
      );
      const questionCategory = categoryForHaystack(questionHaystack);
      if (questionCategory) {
        const key = `${question.id}:q:${questionCategory}`;
        if (!seen.has(key)) {
          seen.add(key);
          matches.push({
            location: qLabel,
            questionId: question.id,
            optionIndex: null,
            category: questionCategory,
          });
        }
      }

      question.options.forEach((option, optionIndex) => {
        const optionCategory = categoryForHaystack(normalizeScanText(option.label));
        if (!optionCategory) return;
        const key = `${question.id}:opt:${optionIndex}:${optionCategory}`;
        if (seen.has(key)) return;
        seen.add(key);
        matches.push({
          location: `${qLabel}, option ${optionIndex + 1}`,
          questionId: question.id,
          optionIndex,
          category: optionCategory,
        });
      });

      // Other rich fields (matrix/nps/etc.) count as the question location, not options.
      const restHaystack = normalizeScanText(
        collectQuestionText(question)
          .filter((part) => part !== question.text && part !== question.code)
          .filter((part) => !question.options.some((option) => option.label === part))
          .join(' ')
      );
      const restCategory = categoryForHaystack(restHaystack);
      if (restCategory) {
        const key = `${question.id}:rest:${restCategory}`;
        if (!seen.has(key)) {
          seen.add(key);
          matches.push({
            location: qLabel,
            questionId: question.id,
            optionIndex: null,
            category: restCategory,
          });
        }
      }
    }
  }

  return matches;
}

/** Build matches for distribute message parts (subject / body / SMS). */
export function collectStructuredMessageMatches(parts: {
  subject?: string;
  body?: string;
  sms?: string;
}): PhishingFlagMatch[] {
  const matches: PhishingFlagMatch[] = [];
  const entries: Array<{ location: string; text: string }> = [
    { location: 'Email subject', text: parts.subject ?? '' },
    { location: 'Email invite', text: parts.body ?? '' },
    { location: 'SMS message', text: parts.sms ?? '' },
  ];
  for (const entry of entries) {
    const category = categoryForHaystack(normalizeScanText(entry.text));
    if (!category) continue;
    matches.push({
      location: entry.location,
      questionId: null,
      optionIndex: null,
      category,
    });
  }
  return matches;
}

export function mediaUploadFlagMatch(): PhishingFlagMatch {
  return {
    location: 'Media upload',
    questionId: null,
    optionIndex: null,
    category: 'Uploaded media',
  };
}

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, ' ');
}

function normalizeScanText(value: string): string {
  return stripHtml(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsPhishingPhrase(haystack: string, phrase: string): boolean {
  if (!phrase) return false;
  if (phrase.includes(' ')) return haystack.includes(phrase);
  return new RegExp(`(?:^| )${phrase}(?: |$)`).test(haystack);
}

function collectQuestionText(question: SurveyQuestion): string[] {
  const parts: string[] = [question.text, question.code];

  for (const option of question.options) {
    parts.push(option.label);
  }

  if (question.matrix) {
    parts.push(question.matrix.leftAnchor, question.matrix.rightAnchor);
    for (const column of question.matrix.columns) {
      parts.push(column.label, ...(column.options ?? []));
    }
    for (const row of question.matrix.rows) {
      parts.push(row.label);
    }
  }

  if (question.nps) {
    parts.push(question.nps.minLabel, question.nps.maxLabel);
  }

  if (question.vanWestendorp) {
    parts.push(question.vanWestendorp.priceLabel);
    for (const row of question.vanWestendorp.rows) {
      parts.push(row.prompt);
    }
  }

  if (question.conjoint) {
    for (const feature of question.conjoint.features) {
      parts.push(feature.name);
      for (const level of feature.levels) {
        parts.push(level.label);
      }
    }
  }

  if (question.thumbsUpDown) {
    for (const choice of question.thumbsUpDown.choices) {
      parts.push(choice.label);
    }
  }

  const study = question.listenAiConfig?.study;
  if (study) {
    parts.push(
      study.title,
      study.description,
      study.introduction,
      study.audienceNotes,
      study.thankYouNote,
      ...(study.objectives ?? []),
      ...(study.moderatorInstructions ?? [])
    );
    for (const guideQuestion of study.discussionGuide) {
      parts.push(guideQuestion.text, guideQuestion.followUpInstructions);
    }
  }

  return parts;
}

export function collectSurveyPublishText(sections: SurveySection[]): string {
  const parts: string[] = [];
  for (const section of sections) {
    parts.push(section.title);
    for (const question of section.questions) {
      parts.push(...collectQuestionText(question));
    }
  }
  return normalizeScanText(parts.filter(Boolean).join(' '));
}

export function collectLiveWorkspaceQuestionText(): string {
  if (typeof document === 'undefined') return '';
  const nodes = document.querySelectorAll(
    '[aria-label="Question text"], [aria-label="Answer option"], [role="textbox"]'
  );
  return Array.from(nodes)
    .map((node) => node.textContent ?? '')
    .join(' ');
}

export function readPersistedSurveySectionsForReview(surveyId: number): SurveySection[] {
  if (typeof window === 'undefined') return [];
  const prefixes = [
    `survey-re:${getSurveyEditorSectionsStorageKey(surveyId)}`,
    `survey-re:${getLegacySurveyEditorSectionsStorageKey(surveyId)}`,
  ];
  const sections: SurveySection[] = [];
  const seen = new Set<string>();

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key || !prefixes.some((prefix) => key === prefix || key.startsWith(`${prefix}:`))) {
      continue;
    }
    try {
      const parsed = JSON.parse(window.localStorage.getItem(key) ?? '') as SurveySection[];
      if (!Array.isArray(parsed)) continue;
      for (const section of parsed) {
        if (!section?.id || seen.has(section.id)) continue;
        seen.add(section.id);
        sections.push(section);
      }
    } catch {
      /* ignore */
    }
  }

  return sections;
}

function findPhishingPhrasesInText(text: string): string[] {
  const haystack = normalizeScanText(text);
  const variants = Array.from(
    new Set([haystack, collapseSpacedLetters(haystack)].filter(Boolean))
  );
  const phrases = PHISHING_REVIEW_PHRASES.filter((phrase) =>
    variants.some((variant) => containsPhishingPhrase(variant, phrase))
  );
  const patterns = PHISHING_REVIEW_PATTERNS.filter((pattern) =>
    variants.some((variant) => pattern.test(variant))
  ).map((pattern) => pattern.source);
  return Array.from(new Set([...phrases, ...patterns]));
}

export function findPhishingPhrases(sections: SurveySection[], extraText = ''): string[] {
  return findPhishingPhrasesInText(
    `${collectSurveyPublishText(sections)} ${extraText} ${collectLiveWorkspaceQuestionText()}`
  );
}

export function surveyHasPhishingLanguage(
  sections: SurveySection[],
  extraText = ''
): boolean {
  return findPhishingPhrases(sections, extraText).length > 0;
}

/** True when shareable / respondent link should show unavailable. */
export function surveyLinkUnavailable(surveyId: number): boolean {
  const state = readPhishingHoldState();
  if (state.account.suspended) return true;
  const c = state.cases.find((item) => item.surveyId === surveyId);
  if (!c) return false;
  return (
    c.holdStatus === 'held' ||
    c.holdStatus === 'verifying' ||
    c.holdStatus === 'suspended'
  );
}
