import {
  getRadarTicketById,
  readPhishingHoldState,
  type RadarSpamAlert,
  type RadarSupportTicket,
} from '@/data/mock-phishing-publish-hold';
import { formatRelativeDate } from '@/data/mock-utils';

export type RadarTicketFieldOption = { value: string; label: string };

export type RadarTicketComment = {
  id: string;
  authorEmail: string;
  body: string;
  createdAt: string;
  relativeLabel: string;
};

export type RadarTicketDetailModel = {
  ticket: RadarSupportTicket;
  title: string;
  dataCenterLabel: string;
  customerEmail: string;
  watchers: string[];
  spamAlert: RadarSpamAlert;
  flaggedLocations: string[];
  caseId: string | null;
  comments: RadarTicketComment[];
  bucket: RadarTicketFieldOption;
  issueType: RadarTicketFieldOption;
  product: RadarTicketFieldOption;
  capability: RadarTicketFieldOption;
  status: RadarTicketFieldOption;
  severity: RadarTicketFieldOption;
  pdms: string[];
};

export const RADAR_BUCKET_OPTIONS: RadarTicketFieldOption[] = [
  { value: 'trust-safety', label: 'Trust & Safety' },
  { value: 'bugs', label: 'Bugs' },
  { value: 'support', label: 'Support' },
];

export const RADAR_ISSUE_TYPE_OPTIONS: RadarTicketFieldOption[] = [
  { value: 'security', label: 'Security' },
  { value: 'spam-abuse', label: 'Spam / Abuse' },
  { value: 'phishing', label: 'Phishing / PII solicit' },
  { value: 'bug-global', label: 'Bug - Global' },
];

export const RADAR_PRODUCT_OPTIONS: RadarTicketFieldOption[] = [
  { value: 'surveys', label: 'Surveys' },
  { value: 'ux', label: 'UX' },
  { value: 'communities', label: 'Communities' },
];

export const RADAR_CAPABILITY_OPTIONS: RadarTicketFieldOption[] = [
  { value: 'ai-check', label: 'AI Check' },
  { value: 'publish', label: 'Publish & distribute' },
  { value: 'other', label: 'Other' },
];

export const RADAR_STATUS_OPTIONS: RadarTicketFieldOption[] = [
  { value: 'open', label: 'Open' },
  { value: 'queued', label: 'Queued - pending information' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
];

export const RADAR_SEVERITY_OPTIONS: RadarTicketFieldOption[] = [
  { value: 'p1', label: 'P1-Critical' },
  { value: 'p2', label: 'P2-High' },
  { value: 'p3', label: 'P3-Normal' },
];

export const RADAR_PDM_NAMES = ['Jayaprakash Pattanaik', 'Kartik Bhat'] as const;

/** Defaults from the spam-alert email sample. */
export const DEMO_RADAR_SPAM_ALERT: RadarSpamAlert = {
  userId: '6526912',
  surveyId: '13861590',
  userEmail: 'sachin.race@gmail.com',
  licenseLevel: 'Essentials',
  dataCenter: 'US',
  country: 'CA',
  creationDate: 'Oct 20, 2026',
  spamFilterPhrases: ['otp'],
};

function pickOption(
  options: RadarTicketFieldOption[],
  value: string
): RadarTicketFieldOption {
  return options.find((option) => option.value === value) ?? options[0]!;
}

function statusOptionForTicket(
  status: RadarSupportTicket['status']
): RadarTicketFieldOption {
  if (status === 'Resolved') return pickOption(RADAR_STATUS_OPTIONS, 'resolved');
  if (status === 'In progress') return pickOption(RADAR_STATUS_OPTIONS, 'in-progress');
  return pickOption(RADAR_STATUS_OPTIONS, 'open');
}

/**
 * Build the Radar ticket detail model for the redesign.
 * Uses live AI Check hold data when this ticket is attached; falls back to
 * the spam-alert email sample for missing fields.
 */
export function buildRadarTicketDetail(
  ticketId: string
): RadarTicketDetailModel | null {
  const ticket = getRadarTicketById(ticketId);
  if (!ticket) return null;

  const hold = readPhishingHoldState();
  const spamAlert: RadarSpamAlert = {
    ...DEMO_RADAR_SPAM_ALERT,
    ...hold.account.spamAlert,
    surveyId:
      hold.account.spamAlert?.surveyId ??
      (hold.account.flaggedSurveyId != null
        ? String(hold.account.flaggedSurveyId)
        : DEMO_RADAR_SPAM_ALERT.surveyId),
    spamFilterPhrases:
      hold.account.spamAlert?.spamFilterPhrases?.length
        ? hold.account.spamAlert.spamFilterPhrases
        : hold.account.flaggedMatches.length > 0
          ? Array.from(new Set(hold.account.flaggedMatches.map((m) => m.category)))
          : DEMO_RADAR_SPAM_ALERT.spamFilterPhrases,
  };

  const heldCase =
    hold.cases.find((item) => item.surveyId === hold.account.flaggedSurveyId) ??
    hold.cases[0] ??
    null;

  const flaggedLocations = hold.account.flaggedMatches.map((match) =>
    match.optionIndex != null
      ? `${match.location} · ${match.category}`
      : `${match.location} · ${match.category}`
  );

  const comments: RadarTicketComment[] = [
    {
      id: 'c-system',
      authorEmail: 'ai-check@questionpro.com',
      body: `AI Check opened this ticket after a publish scan flagged spam / PII solicitation. ${spamAlert.spamFilterPhrases.join(', ')}.`,
      createdAt: ticket.createdAt,
      relativeLabel: formatRelativeDate(ticket.createdAt),
    },
    {
      id: 'c-status',
      authorEmail: 'trust.safety@questionpro.com',
      body: `Status set to ${ticket.status}. Check user ASAP.`,
      createdAt: ticket.createdAt,
      relativeLabel: formatRelativeDate(ticket.createdAt),
    },
  ];

  return {
    ticket,
    title: `[AI Check] Spam / PII solicit — Survey ${spamAlert.surveyId} [${spamAlert.dataCenter}]`,
    dataCenterLabel: `${spamAlert.dataCenter} - (QP)`,
    customerEmail: spamAlert.userEmail,
    watchers: ['Debashish Gahan', 'Edgar Vardanyan', 'Trust & Safety'],
    spamAlert,
    flaggedLocations,
    caseId: heldCase?.caseId ?? null,
    comments,
    bucket: pickOption(RADAR_BUCKET_OPTIONS, 'support'),
    issueType: pickOption(RADAR_ISSUE_TYPE_OPTIONS, 'security'),
    product: pickOption(RADAR_PRODUCT_OPTIONS, 'surveys'),
    capability: pickOption(RADAR_CAPABILITY_OPTIONS, 'other'),
    status: statusOptionForTicket(ticket.status),
    severity: pickOption(RADAR_SEVERITY_OPTIONS, 'p1'),
    pdms: [...RADAR_PDM_NAMES],
  };
}

export function formatSpamAlertDescription(alert: RadarSpamAlert): string {
  return [
    `User id: ${alert.userId}`,
    `Survey id: ${alert.surveyId}`,
    `User email: ${alert.userEmail}`,
    `License level: ${alert.licenseLevel}`,
    `DC: ${alert.dataCenter}`,
    `Country: ${alert.country}`,
    `Creation Date: ${alert.creationDate}`,
    '',
    `SPAM Filter words/phrases: ${alert.spamFilterPhrases.join(', ')}`,
    '',
    'Check user ASAP.',
  ].join('\n');
}
