export const MEMBER_STATUSES = ['Verified', 'New', 'Pending Moderator Approval'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const MEMBER_SOURCES = ['Upload', 'Qualifying Survey', 'Web'] as const;
export type MemberSource = (typeof MEMBER_SOURCES)[number];

export interface CommunityMember {
  id: string;
  email: string;
  name: string;
  username: string;
  registeredOn: string;
  source: MemberSource;
  status: MemberStatus;
}

export interface ProfileLogEntry {
  id: string;
  at: string;
  memberId: string;
  memberName: string;
  field: string;
  previous: string;
  next: string;
  changedBy: string;
}

export interface MemberScheduler {
  id: string;
  name: string;
  frequency: string;
  nextRun: string;
  active: boolean;
}

const SCREENSHOT_MEMBERS: CommunityMember[] = [
  {
    id: '1873601',
    email: 'kartik.r.bhat-what25@gmail.com',
    name: 'kartik.r.bhat-what25',
    username: '',
    registeredOn: '2026-01-07',
    source: 'Upload',
    status: 'Verified',
  },
  {
    id: '1873603',
    email: 'kartik.r.bhat-what15@gmail.com',
    name: 'kartik.r.bhat-what15',
    username: '',
    registeredOn: '2026-01-07',
    source: 'Upload',
    status: 'New',
  },
  {
    id: '1873599',
    email: 'kartik.r.bhat-what15@gmail.com',
    name: 'kartik.r.bhat-what15',
    username: '',
    registeredOn: '2026-01-07',
    source: 'Upload',
    status: 'New',
  },
  {
    id: '1873598',
    email: 'kartik.r.bhat-what2@gmail.com',
    name: 'kartik.r.bhat-what2',
    username: '',
    registeredOn: '2026-01-07',
    source: 'Upload',
    status: 'Pending Moderator Approval',
  },
  {
    id: '1873597',
    email: 'kartik.r.bhat-what1@gmail.com',
    name: 'kartik.r.bhat-what1',
    username: '',
    registeredOn: '2026-01-07',
    source: 'Upload',
    status: 'Pending Moderator Approval',
  },
  {
    id: '1873596',
    email: 'kartik.r.bhat-what@gmail.com',
    name: 'kartik.r.bhat-what',
    username: '',
    registeredOn: '2026-01-07',
    source: 'Upload',
    status: 'Pending Moderator Approval',
  },
  {
    id: '1873589',
    email: 'kartik.r.bhat-ux@gmail.com',
    name: 'Kartik Bhat',
    username: '',
    registeredOn: '2025-11-24',
    source: 'Qualifying Survey',
    status: 'New',
  },
  {
    id: '1873568',
    email: 'howdoesthiswork@gmail.com',
    name: 'Kartik bhat',
    username: '',
    registeredOn: '2025-09-18',
    source: 'Qualifying Survey',
    status: 'Pending Moderator Approval',
  },
  {
    id: '1873555',
    email: 'kartik.r.bhat-e@gmail.com',
    name: 'Kartik bhat',
    username: 'dfasdsadasd',
    registeredOn: '2025-07-03',
    source: 'Web',
    status: 'Pending Moderator Approval',
  },
];

const FIRST_NAMES = [
  'Maya',
  'Owen',
  'Priya',
  'Luis',
  'Hannah',
  'Arjun',
  'Sofia',
  'Ethan',
  'Naomi',
  'Diego',
  'Leila',
  'Jonah',
  'Amira',
  'Caleb',
  'Rosa',
  'Felix',
];

const LAST_NAMES = [
  'Sharma',
  'Alvarez',
  'Okonkwo',
  'Bergstrom',
  'Nakamura',
  'Iyer',
  'Santos',
  'Rahman',
  'Kovacs',
  'Adeyemi',
  'Fischer',
  'Moreau',
  'Kapoor',
  'Delgado',
  'Nguyen',
  'Walsh',
];

const DOMAINS = ['gmail.com', 'outlook.com', 'yahoo.com', 'questionpro.com'];

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function daysBefore(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function buildAdditionalMembers(): CommunityMember[] {
  const members: CommunityMember[] = [];
  for (let index = 0; index < 64; index += 1) {
    const first = FIRST_NAMES[index % FIRST_NAMES.length];
    const last = LAST_NAMES[(index * 3) % LAST_NAMES.length];
    const domain = DOMAINS[index % DOMAINS.length];
    let name = `${first} ${last}`;
    let email = `${first}.${last}${index + 1}@${domain}`.toLowerCase();
    let username = index % 4 === 0 ? `${first}.${last}`.toLowerCase() : '';

    if (index === 3) {
      name =
        'Alexandra Montgomery-Harrington, Director of Longitudinal Community Research for Healthcare Professionals';
    }
    if (index === 5) {
      name = '';
      username = '';
    }
    if (index === 7) {
      email = 'north.america.and.emea.healthcare.professionals.panel.coordinator@questionpro.com';
    }
    if (index === 9) {
      username = 'community.panel.coordinator.north.america.emea';
    }

    members.push({
      id: String(1873554 - index),
      email,
      name,
      username,
      registeredOn: daysBefore('2025-07-02', index * 5),
      source: MEMBER_SOURCES[index % MEMBER_SOURCES.length],
      status: MEMBER_STATUSES[index % MEMBER_STATUSES.length],
    });
  }
  return members;
}

export const MOCK_COMMUNITY_MEMBERS: CommunityMember[] = [
  ...SCREENSHOT_MEMBERS,
  ...buildAdditionalMembers(),
];

export const MEMBER_PROFILE_LOGS: ProfileLogEntry[] = [
  {
    id: 'log-1',
    at: '2026-12-02T09:14',
    memberId: '1873601',
    memberName: 'kartik.r.bhat-what25',
    field: 'Status',
    previous: 'New',
    next: 'Verified',
    changedBy: 'Kartik Bhat',
  },
  {
    id: 'log-2',
    at: '2026-11-18T16:02',
    memberId: '1873555',
    memberName: 'Kartik bhat',
    field: 'Username',
    previous: '',
    next: 'dfasdsadasd',
    changedBy: 'Kartik Bhat',
  },
  {
    id: 'log-3',
    at: '2026-11-24T11:40',
    memberId: '1873589',
    memberName: 'Kartik Bhat',
    field: 'Name',
    previous: 'kartik.r.bhat-ux',
    next: 'Kartik Bhat',
    changedBy: 'Aisha Rahman',
  },
  {
    id: 'log-4',
    at: '2026-09-18T08:05',
    memberId: '1873568',
    memberName: 'Kartik bhat',
    field: 'Status',
    previous: 'New',
    next: 'Pending Moderator Approval',
    changedBy: 'System',
  },
  {
    id: 'log-5',
    at: '2026-01-07T10:22',
    memberId: '1873598',
    memberName: 'kartik.r.bhat-what2',
    field: 'Source',
    previous: 'Web',
    next: 'Upload',
    changedBy: 'Moderator',
  },
  {
    id: 'log-6',
    at: '2026-01-07T10:18',
    memberId: '1873596',
    memberName: 'kartik.r.bhat-what',
    field: 'Status',
    previous: 'New',
    next: 'Pending Moderator Approval',
    changedBy: 'System',
  },
  {
    id: 'log-7',
    at: '2025-12-11T14:36',
    memberId: '1873597',
    memberName: 'kartik.r.bhat-what1',
    field: 'Email address',
    previous: 'kartik.r.bhat-what1+old@gmail.com',
    next: 'kartik.r.bhat-what1@gmail.com',
    changedBy: 'Kartik Bhat',
  },
  {
    id: 'log-8',
    at: '2025-11-02T09:48',
    memberId: '1873603',
    memberName: 'kartik.r.bhat-what15',
    field: 'Name',
    previous:
      'Kartik Ramesh Bhat — Customer Advisory Panel respondent imported from the January upload batch',
    next: 'kartik.r.bhat-what15',
    changedBy: 'Import',
  },
  {
    id: 'log-9',
    at: '2025-08-19T13:05',
    memberId: '1873555',
    memberName: 'Kartik bhat',
    field: 'Status',
    previous: 'New',
    next: 'Pending Moderator Approval',
    changedBy: 'System',
  },
  {
    id: 'log-10',
    at: '2025-07-03T18:27',
    memberId: '1873555',
    memberName: 'Kartik bhat',
    field: 'Source',
    previous: '',
    next: 'Web',
    changedBy: 'System',
  },
];

export const MEMBER_SCHEDULERS: MemberScheduler[] = [
  {
    id: 'opt-in',
    name: 'Double opt-in reminder',
    frequency: 'Weekly',
    nextRun: '2026-12-08',
    active: true,
  },
  {
    id: 'inactive',
    name: 'Inactive member cleanup',
    frequency: 'Monthly',
    nextRun: '2027-01-01',
    active: true,
  },
  {
    id: 'profile',
    name: 'Profile completeness nudge',
    frequency: 'Daily',
    nextRun: '2026-12-05',
    active: false,
  },
  {
    id: 'digest',
    name: 'Moderator approval digest',
    frequency: 'Weekdays',
    nextRun: '2026-12-07',
    active: true,
  },
  {
    id: 'welcome',
    name: 'Welcome email for new members',
    frequency: 'Daily',
    nextRun: '2026-12-05',
    active: true,
  },
  {
    id: 'reengage',
    name: 'Re-engagement survey',
    frequency: 'Quarterly',
    nextRun: '2027-01-15',
    active: true,
  },
  {
    id: 'points',
    name: 'Points expiry notice',
    frequency: 'Monthly',
    nextRun: '2026-12-31',
    active: false,
  },
  {
    id: 'birthday',
    name: 'Birthday points',
    frequency: 'Daily',
    nextRun: '2026-12-05',
    active: true,
  },
];

export function formatMemberDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');
  if (!year || !month || !day) return value;
  return `${month}/${day}/${year}`;
}

export function formatMemberDateTime(value: string): string {
  const date = formatMemberDate(value);
  const time = value.length >= 16 ? value.slice(11, 16) : '';
  return time ? `${date} ${time}` : date;
}
