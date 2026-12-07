import {
  DEFAULT_RESPONDENTS_LIST_ID,
  DEFAULT_RESPONDENTS_LIST_NAME,
} from '@listenai-contacts/constants/lists';
import type {
  CollectorStudy,
  Contact,
  ContactList,
  ListenAiContactsState,
} from '@listenai-contacts/types/models';

const USER_ID = 'user-demo';
const USER_NAME = 'Demo Account';

const studies: CollectorStudy[] = [
  { id: 'study-onboarding', name: 'Onboarding Interview Study' },
  { id: 'study-nps', name: 'NPS Follow-up Conversations' },
  { id: 'study-churn', name: 'Churn Deep Dive' },
];

const now = Date.now();
const daysAgo = (n: number) => new Date(now - n * 24 * 60 * 60 * 1000).toISOString();

const lists: ContactList[] = [
  {
    id: DEFAULT_RESPONDENTS_LIST_ID,
    userId: USER_ID,
    name: DEFAULT_RESPONDENTS_LIST_NAME,
    description:
      'Default contact list. New contacts from projects and uploads land here unless you choose another list.',
    contactCount: 2,
    customFieldCount: 0,
    lastUsedInCollectorAt: null,
    createdByUserId: USER_ID,
    createdByName: 'System',
    createdAt: daysAgo(60),
    updatedAt: daysAgo(0),
    purpose: 'respondents',
    isDefault: true,
  },
  {
    id: 'clist-kothrud',
    userId: USER_ID,
    name: 'Kothrud Household Panel',
    description: 'Assigned household visits across Kothrud and Erandwane for energy-audit interviews.',
    contactCount: 3,
    customFieldCount: 0,
    lastUsedInCollectorAt: null,
    createdByUserId: USER_ID,
    createdByName: USER_NAME,
    createdAt: daysAgo(28),
    updatedAt: daysAgo(1),
    purpose: 'respondents',
  },
];

const contacts: Contact[] = [
  {
    id: 'c-default-1',
    contactListId: DEFAULT_RESPONDENTS_LIST_ID,
    name: 'Asha Verma',
    email: 'asha.verma@example.com',
    phone: '+919811122233',
    company: null,
    role: null,
    status: 'active',
    poolType: 'respondent',
    customFieldValues: {},
    lastInvitedAt: null,
    lastCompletedInterviewAt: null,
    createdAt: daysAgo(12),
    updatedAt: daysAgo(12),
  },
  {
    id: 'c-default-2',
    contactListId: DEFAULT_RESPONDENTS_LIST_ID,
    name: 'Imran Sheikh',
    email: 'imran.sheikh@example.com',
    phone: '+919844455566',
    company: null,
    role: null,
    status: 'active',
    poolType: 'respondent',
    customFieldValues: {},
    lastInvitedAt: daysAgo(4),
    lastCompletedInterviewAt: null,
    createdAt: daysAgo(10),
    updatedAt: daysAgo(4),
  },
  {
    id: 'c-1',
    contactListId: 'clist-kothrud',
    name: 'Ananya Deshmukh',
    email: 'ananya.deshmukh@example.com',
    phone: '+919876543210',
    company: 'Self-employed',
    role: 'Household head',
    status: 'active',
    poolType: 'respondent',
    customFieldValues: {},
    lastInvitedAt: daysAgo(2),
    lastCompletedInterviewAt: null,
    createdAt: daysAgo(20),
    updatedAt: daysAgo(2),
  },
  {
    id: 'c-2',
    contactListId: 'clist-kothrud',
    name: 'Rahul Kulkarni',
    email: 'rahul.kulkarni@example.com',
    phone: '+919822334455',
    company: null,
    role: null,
    status: 'active',
    poolType: 'respondent',
    customFieldValues: {},
    lastInvitedAt: daysAgo(5),
    lastCompletedInterviewAt: daysAgo(4),
    createdAt: daysAgo(22),
    updatedAt: daysAgo(4),
  },
  {
    id: 'c-3',
    contactListId: 'clist-kothrud',
    name: 'Meera Joshi',
    email: 'meera.joshi@example.com',
    phone: '+919900112233',
    company: 'Pune Municipal Corp',
    role: 'Resident',
    status: 'active',
    poolType: 'respondent',
    customFieldValues: {},
    lastInvitedAt: null,
    lastCompletedInterviewAt: null,
    createdAt: daysAgo(18),
    updatedAt: daysAgo(18),
  },
];

/** Seeded lists so Field Contacts feels like a working directory, not an empty shell. */
export function createInitialState(): ListenAiContactsState {
  return {
    lists: structuredClone(lists),
    contacts: structuredClone(contacts),
    fields: [],
    imports: [],
    studies: structuredClone(studies),
    importPreviews: {},
  };
}

export const DEMO_USER = {
  id: USER_ID,
  name: USER_NAME,
} as const;
