export interface SurveyVersionChange {
  id: string;
  action: 'Added' | 'Updated' | 'Deleted';
  type: string;
  resource: string;
}

export interface SurveyVersion {
  id: string;
  savedAt: string;
  author: string;
  authorInitial: string;
  published: boolean;
  /** Required on published versions. */
  name?: string;
  /** Key changes since the previous published version. Omitted on the first publish. */
  aiSummary?: string;
  changes: SurveyVersionChange[];
}

export const SURVEY_VERSION_AUTHOR = 'Kartik Bhat';

/** Version history shown from the workspace clock, matching QuestionPro Survey Versions. */
export const MOCK_SURVEY_VERSIONS: SurveyVersion[] = [
  {
    id: 'version-2026-12-01-161453',
    savedAt: '01/12/2026 : 04:14:53 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: true,
    name: 'V3',
    aiSummary:
      'Since V2, Block 8 was added and Q29 was introduced as a new choice question. No existing questions were removed.',
    changes: [
      { id: 'c1', action: 'Added', type: 'block', resource: 'Block 8' },
      { id: 'c2', action: 'Added', type: 'CHOICE', resource: 'Q29 Question 29' },
    ],
  },
  {
    id: 'version-2026-11-06-213759',
    savedAt: '06/11/2026 : 09:37:59 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: true,
    name: 'V2',
    aiSummary:
      'Since V1, Q8 select-many was added and the Q7 image chooser was updated. Padded answers and auto-submit were introduced on the image and choice questions.',
    changes: [
      { id: 'c3', action: 'Added', type: 'CHOICE', resource: 'Q8 Select many' },
      { id: 'c4', action: 'Updated', type: 'CHOICE', resource: 'Q7 Image chooser' },
    ],
  },
  {
    id: 'version-2026-10-29-191857',
    savedAt: '29/10/2026 : 07:18:57 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: false,
    aiSummary:
      'Since V1, Q6 was added as a padded select-one question with auto-submit.',
    changes: [
      { id: 'c5', action: 'Added', type: 'CHOICE', resource: 'Q6 Padded select one' },
    ],
  },
  {
    id: 'version-2026-10-29-191746',
    savedAt: '29/10/2026 : 07:17:46 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: false,
    aiSummary:
      'Since V1, Q5 was added as a dropdown and the Q4 comment prompt was updated with instructions.',
    changes: [
      { id: 'c6', action: 'Added', type: 'CHOICE', resource: 'Q5 Dropdown' },
      { id: 'c7', action: 'Updated', type: 'TEXT', resource: 'Q4 Comment box' },
    ],
  },
  {
    id: 'version-2026-10-27-190911',
    savedAt: '27/10/2026 : 07:09:11 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: false,
    aiSummary:
      'Since V1, Q3 was added with Online, Direct Contact, and Other channels groups.',
    changes: [
      { id: 'c8', action: 'Added', type: 'block', resource: 'Block 1' },
      { id: 'c9', action: 'Added', type: 'CHOICE', resource: 'Q3 Grouped options' },
    ],
  },
  {
    id: 'version-2026-10-27-152827',
    savedAt: '27/10/2026 : 03:28:27 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: true,
    name: 'V1',
    changes: [
      { id: 'c10', action: 'Added', type: 'CHOICE', resource: 'Q2 Image chooser' },
      { id: 'c11', action: 'Added', type: 'CHOICE', resource: 'Q1 Select one' },
    ],
  },
  {
    id: 'version-2026-10-27-152821',
    savedAt: '27/10/2026 : 03:28:21 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: false,
    changes: [{ id: 'c12', action: 'Updated', type: 'survey', resource: 'Survey title' }],
  },
  {
    id: 'version-2026-10-27-152814',
    savedAt: '27/10/2026 : 03:28:14 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: false,
    changes: [{ id: 'c13', action: 'Added', type: 'block', resource: 'Block 1' }],
  },
  {
    id: 'version-2026-10-27-152739',
    savedAt: '27/10/2026 : 03:27:39 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: false,
    changes: [{ id: 'c14', action: 'Added', type: 'survey', resource: 'Survey created' }],
  },
  {
    id: 'version-2026-10-27-152733',
    savedAt: '27/10/2026 : 03:27:33 PM',
    author: SURVEY_VERSION_AUTHOR,
    authorInitial: 'K',
    published: false,
    changes: [{ id: 'c15', action: 'Added', type: 'survey', resource: 'Draft started' }],
  },
];
