export const PROFILE_FIELD_TYPE_GROUPS = [
  { label: 'Media type', options: ['Image'] },
  { label: 'Multiple choice', options: ['Single select', 'Multi select'] },
  { label: 'Date/ Time', options: ['Date/ Birthday', 'Date/ Time'] },
  {
    label: 'Free form',
    options: ['Large Text/ Description', 'Single Line Text Box', 'Numeric'],
  },
  {
    label: 'ZipCodes/ Location',
    options: [
      'AU Zipcode',
      'Belgium ZipCode',
      'Brazil ZipCode',
      'CA ZipCode',
      'France Zipcode',
      'Germany ZipCode',
      'Japan ZipCode',
      'Mexico ZipCode',
      'Spain ZipCode',
      'UK ZipCode',
      'US ZipCode',
      'ZipCode +4',
    ],
  },
  { label: 'Misc', options: ['International mailing address'] },
  { label: 'US/Canada University', options: ['US/Canada University'] },
] as const;

export type ProfileFieldType =
  | (typeof PROFILE_FIELD_TYPE_GROUPS)[number]['options'][number]
  | 'Single Select'
  | 'Multi Select'
  | 'Large Text / Description';

export interface CommunityProfileField {
  id: string;
  label: string;
  title?: string;
  required: boolean;
  groupId: string | null;
  type: ProfileFieldType;
  choices: string[];
  language?: string;
  privateField?: boolean;
  conditionalLogic?: boolean;
  conditionFieldId?: string;
  customVariable?: string;
  dataShareVisual?: string;
  /** Hidden Single select filled from this birthday field. */
  linkedFieldId?: string;
  /** Birthday field that fills this hidden Single select. */
  sourceFieldId?: string;
  /** Upper bounds of the linked age ranges. The next range starts one year later. */
  ageRangeEnds?: number[];
  /** When member ages were last placed into the derived ranges. */
  ageRangeSyncedAt?: string;
  /** Range ends that were current at the last sync. */
  ageRangeSyncedEnds?: number[];
}

export interface ProfileGroup {
  id: string;
  name: string;
  description: string;
}

export interface ProfilingSurvey {
  id: string;
  name: string;
  mappedQuestions: number | null;
  status: 'Active' | 'Draft';
}

export interface DefaultSurvey {
  id: string;
  name: string;
  audience: string;
  status: 'Active' | 'Paused';
}

export const MOCK_PROFILE_FIELDS: CommunityProfileField[] = [
  {
    id: 'age-bracket',
    label: 'Please select your age bracket',
    required: false,
    groupId: null,
    type: 'Single Select',
    choices: ['Under 18', '18–24', '25–34', '35–44', '45–54', '55–64', '65 or older'],
  },
  {
    id: 'gender',
    label: 'Please select your gender',
    required: false,
    groupId: null,
    type: 'Single Select',
    choices: ['Female', 'Male', 'Non-binary', 'Prefer not to say'],
  },
  {
    id: 'income',
    label: 'Annual income',
    required: false,
    groupId: null,
    type: 'Single Select',
    choices: [
      'Under $25,000',
      '$25,000–$49,999',
      '$50,000–$74,999',
      '$75,000–$99,999',
      '$100,000–$149,999',
      '$150,000 or more',
      'Prefer not to say',
    ],
  },
  {
    id: 'colours',
    label: 'Please select your favourite colours',
    required: true,
    groupId: null,
    type: 'Multi Select',
    choices: ['Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 'Purple'],
  },
  {
    id: 'credit-cards',
    label: 'Which of the following credit cards do you use?',
    required: false,
    groupId: null,
    type: 'Multi Select',
    choices: ['Visa', 'Mastercard', 'American Express', 'Discover', 'None of these'],
  },
  {
    id: 'card-count',
    label: 'How many Credit cards do you have?',
    required: true,
    groupId: null,
    type: 'Numeric',
    choices: [],
  },
  {
    id: 'mobile',
    label: 'Mobile number',
    required: false,
    groupId: null,
    type: 'Numeric',
    choices: [],
  },
  {
    id: 'red-visa',
    label: 'Why have you not purchased a red Visa card?',
    required: false,
    groupId: null,
    type: 'Large Text / Description',
    choices: [],
  },
  {
    id: 'ethnicity',
    label: 'Ethnicity',
    required: false,
    groupId: null,
    type: 'Single Select',
    choices: [
      'Asian',
      'Black or African American',
      'Hispanic or Latino',
      'Middle Eastern or North African',
      'White',
      'Another ethnicity',
      'Prefer not to say',
    ],
  },
];

export const MOCK_PROFILE_GROUPS: ProfileGroup[] = [
  { id: 'demographics', name: 'Demographics', description: 'Age, gender, and household basics' },
  { id: 'household', name: 'Household', description: 'Who lives at home and how the household shops' },
  { id: 'financial', name: 'Financial', description: 'Income, cards, and spending ranges' },
  { id: 'lifestyle', name: 'Lifestyle', description: 'Interests used to match surveys' },
  { id: 'contact', name: 'Contact details', description: 'How the community can reach the member' },
  { id: 'employment', name: 'Employment', description: 'Work status and industry' },
  {
    id: 'healthcare-panel',
    name: 'North America and EMEA healthcare professionals — longitudinal panel attributes',
    description: 'Credentials and care setting for the healthcare panel',
  },
  { id: 'preferences', name: 'Preferences', description: '' },
];

export const MOCK_PROFILING_SURVEYS: ProfilingSurvey[] = [
  { id: 'onboarding', name: 'Member onboarding profile', mappedQuestions: 12, status: 'Active' },
  { id: 'household-update', name: 'Annual household panel update', mappedQuestions: 8, status: 'Active' },
  { id: 'cards', name: 'Credit card ownership screener', mappedQuestions: 6, status: 'Active' },
  { id: 'category', name: 'Category purchase habits', mappedQuestions: 15, status: 'Draft' },
  { id: 'healthcare', name: 'Healthcare professional background', mappedQuestions: 9, status: 'Active' },
  { id: 'retail', name: 'Retail shopper lifestyle', mappedQuestions: 11, status: 'Active' },
  {
    id: 'welcome-long',
    name: 'Community welcome profile for new members joining through the qualifying survey',
    mappedQuestions: 7,
    status: 'Active',
  },
  { id: 'language', name: 'Ethnicity and language', mappedQuestions: null, status: 'Draft' },
];

export const MOCK_DEFAULT_SURVEYS: DefaultSurvey[] = [
  { id: 'welcome', name: 'Welcome to the community', audience: 'New members', status: 'Active' },
  { id: 'check-in', name: 'Quarterly panel check-in', audience: 'Verified members', status: 'Active' },
  { id: 'orientation', name: 'New member orientation', audience: 'New members', status: 'Active' },
  { id: 'rewards', name: 'Points and rewards overview', audience: 'All members', status: 'Paused' },
  { id: 'guidelines', name: 'Community guidelines', audience: 'All members', status: 'Active' },
  { id: 'interest', name: 'Product interest inventory', audience: 'Verified members', status: 'Active' },
  {
    id: 'long-default',
    name: 'North America and EMEA healthcare professionals — first-month engagement survey',
    audience: 'Healthcare panel',
    status: 'Active',
  },
  { id: 'unassigned', name: 'Seasonal shopping diary', audience: '', status: 'Paused' },
];

export function communityProfileFieldsStorageKey(communityId: string | number): string {
  return `community-profile-fields-v1-${communityId}`;
}

export function cloneCommunityProfileFields(
  fields: CommunityProfileField[] = MOCK_PROFILE_FIELDS
): CommunityProfileField[] {
  return fields.map((field) => ({
    ...field,
    choices: [...field.choices],
    ageRangeEnds: field.ageRangeEnds ? [...field.ageRangeEnds] : undefined,
    ageRangeSyncedEnds: field.ageRangeSyncedEnds ? [...field.ageRangeSyncedEnds] : undefined,
  }));
}

function isProfileField(value: unknown): value is CommunityProfileField {
  if (!value || typeof value !== 'object') return false;
  const field = value as Partial<CommunityProfileField>;
  return (
    typeof field.id === 'string' &&
    typeof field.label === 'string' &&
    typeof field.type === 'string' &&
    Array.isArray(field.choices)
  );
}

/** Reads saved community profile fields, including derived age ranges from DOB. */
export function readCommunityProfileFields(
  communityId: string | number
): CommunityProfileField[] {
  if (typeof window === 'undefined') return cloneCommunityProfileFields();
  try {
    const raw = window.localStorage.getItem(
      `survey-re:${communityProfileFieldsStorageKey(communityId)}`
    );
    if (raw === null || raw.trim() === '') return cloneCommunityProfileFields();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return cloneCommunityProfileFields();
    const fields = parsed.filter(isProfileField).map((field) => ({
      ...field,
      choices: [...field.choices],
      ageRangeEnds: field.ageRangeEnds ? [...field.ageRangeEnds] : undefined,
      ageRangeSyncedEnds: field.ageRangeSyncedEnds
        ? [...field.ageRangeSyncedEnds]
        : undefined,
    }));
    return fields.length > 0 ? fields : cloneCommunityProfileFields();
  } catch {
    return cloneCommunityProfileFields();
  }
}

export function communityProfileFilterLabel(field: CommunityProfileField): string {
  const label = field.label.trim() || field.title?.trim() || field.id;
  if (field.sourceFieldId) return `${label} (derived)`;
  return label;
}

/** Profile fields available when filtering Send recipients. */
export function communityProfileFilterOptions(
  fields: CommunityProfileField[]
): Array<{ value: string; label: string }> {
  return fields.map((field) => ({
    value: `profile:${field.id}`,
    label: communityProfileFilterLabel(field),
  }));
}
