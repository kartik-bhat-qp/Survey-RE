export type EmployeeStudyStatus = 'Active' | 'Draft' | 'Closed';

export type EmployeeStudyType =
  | '360 Review'
  | 'Engagement'
  | 'Pulse'
  | 'Exit'
  | 'Lifecycle'
  | 'eNPS';

export interface EmployeeStudyFolder {
  id: string;
  label: string;
}

export interface EmployeeStudy {
  id: number;
  name: string;
  type: EmployeeStudyType;
  createdAt: string;
  responses: number;
  deployments: number;
  status: EmployeeStudyStatus;
  folderId: string;
}

export const EMPLOYEE_EXPERIENCE_WORKFORCE = 'Employee 1st (15 Employees)';

export const EMPLOYEE_STUDY_FOLDERS: EmployeeStudyFolder[] = [
  { id: 'pdm', label: 'PDM' },
  { id: 'people-team', label: 'People team' },
  { id: 'leadership', label: 'Leadership' },
];

export const NEW_STUDY_TYPES: EmployeeStudyType[] = [
  '360 Review',
  'Engagement',
  'Pulse',
  'Exit',
  'Lifecycle',
  'eNPS',
];

export const EMPLOYEE_STUDY_STATUSES: EmployeeStudyStatus[] = ['Active', 'Draft', 'Closed'];

export const EMPLOYEE_STUDIES: EmployeeStudy[] = [
  {
    id: 1,
    name: '360 Review - 1',
    type: '360 Review',
    createdAt: '2025-10-03',
    responses: 0,
    deployments: 2,
    status: 'Active',
    folderId: 'pdm',
  },
  {
    id: 2,
    name: 'Quarterly engagement pulse',
    type: 'Pulse',
    createdAt: '2025-09-18',
    responses: 146,
    deployments: 1,
    status: 'Active',
    folderId: 'people-team',
  },
  {
    id: 3,
    name: 'Exit interview — North America customer operations',
    type: 'Exit',
    createdAt: '2025-08-02',
    responses: 38,
    deployments: 4,
    status: 'Active',
    folderId: 'people-team',
  },
  {
    id: 4,
    name: 'New hire 30-day check-in',
    type: 'Lifecycle',
    createdAt: '2025-07-14',
    responses: 0,
    deployments: 0,
    status: 'Draft',
    folderId: 'people-team',
  },
  {
    id: 5,
    name: 'Monthly eNPS',
    type: 'eNPS',
    createdAt: '2025-06-01',
    responses: 512,
    deployments: 8,
    status: 'Active',
    folderId: 'leadership',
  },
  {
    id: 6,
    name: 'Manager effectiveness 360',
    type: '360 Review',
    createdAt: '2025-05-22',
    responses: 87,
    deployments: 1,
    status: 'Closed',
    folderId: 'leadership',
  },
  {
    id: 7,
    name: 'Annual engagement survey for the global employee experience program — all regions',
    type: 'Engagement',
    createdAt: '2025-04-09',
    responses: 2406,
    deployments: 3,
    status: 'Closed',
    folderId: 'leadership',
  },
  {
    id: 8,
    name: 'Benefits satisfaction',
    type: 'Engagement',
    createdAt: '2025-03-11',
    responses: 19,
    deployments: 1,
    status: 'Draft',
    folderId: 'people-team',
  },
  {
    id: 9,
    name: 'Safety climate pulse',
    type: 'Pulse',
    createdAt: '2025-02-17',
    responses: 0,
    deployments: 1,
    status: 'Active',
    folderId: 'people-team',
  },
  {
    id: 10,
    name: 'Internal mobility intent',
    type: 'Lifecycle',
    createdAt: '2024-11-28',
    responses: 64,
    deployments: 2,
    status: 'Active',
    folderId: 'people-team',
  },
];
