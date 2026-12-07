export type ContactStatus = 'active' | 'invalid' | 'bounced' | 'unsubscribed';

/**
 * List purpose. Contacts UI currently uses `respondents` only
 * (predefined contacts for Assigned projects).
 * `field_agent_pool` is reserved for a future Field Team capacity flow.
 */
export type ContactListPurpose = 'respondents' | 'field_agent_pool';

/** Contact kind. Prototype Contacts are always `respondent`. */
export type ContactPoolType = 'respondent' | 'field_agent';

export type CustomFieldType = 'text' | 'number' | 'date' | 'single_select';

export type ImportStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'partially_imported'
  | 'failed';

export interface ContactList {
  id: string;
  userId: string;
  name: string;
  description: string;
  contactCount: number;
  customFieldCount: number;
  lastUsedInCollectorAt: string | null;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  /** Always `respondents` in current Contacts UI. */
  purpose: ContactListPurpose;
  /** System Default list — always present; cannot be deleted. */
  isDefault?: boolean;
}

export interface Contact {
  id: string;
  contactListId: string;
  name: string;
  email: string;
  /** E.164-normalised when possible, e.g. "+15550100". */
  phone: string;
  company: string | null;
  role: string | null;
  status: ContactStatus;
  /** Always `respondent` for Contacts lists today. */
  poolType: ContactPoolType;
  customFieldValues: Record<string, string>;
  lastInvitedAt: string | null;
  lastCompletedInterviewAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomField {
  id: string;
  contactListId: string;
  label: string;
  /** snake_case key */
  key: string;
  type: CustomFieldType;
  required: boolean;
  options: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ContactImport {
  id: string;
  contactListId: string;
  fileName: string;
  uploadedByUserId: string;
  uploadedByName: string;
  totalRows: number;
  importedRows: number;
  duplicateRows: number;
  invalidRows: number;
  status: ImportStatus;
  errorSummary: string | null;
  createdAt: string;
  completedAt: string | null;
  hasInvalidRows: boolean;
  /** Raw invalid rows retained for download (§9.14). */
  invalidRowDetails?: ImportInvalidRow[];
}

export interface ImportInvalidRow {
  rowNumber: number;
  email: string | null;
  rawValue: string;
  reason: string;
}

export interface CollectorStudy {
  id: string;
  name: string;
}

export type DuplicateHandling =
  | 'skip'
  | 'update'
  | 'create_if_unique';

export interface ImportColumnMapping {
  csvHeader: string;
  /** Built-in field, `custom:{key}`, `create:{label}`, or `ignore` */
  target: string;
  newFieldLabel?: string;
}

export interface ImportPreviewRequest {
  contactListId: string;
  fileName: string;
  headers: string[];
  rows: string[][];
  mappings: ImportColumnMapping[];
  duplicateHandling: DuplicateHandling;
}

export interface ImportPreviewResult {
  totalRows: number;
  validContacts: number;
  duplicateRows: number;
  invalidRows: number;
  invalidRowDetails: ImportInvalidRow[];
  previewToken: string;
}

export interface ImportCommitRequest {
  contactListId: string;
  previewToken: string;
  duplicateHandling: DuplicateHandling;
}

export interface ImportCommitResult {
  importId: string;
  importedRows: number;
  duplicateRows: number;
  invalidRows: number;
}

export interface ListenAiContactsState {
  lists: ContactList[];
  contacts: Contact[];
  fields: CustomField[];
  imports: ContactImport[];
  studies: CollectorStudy[];
  /** Transient preview payloads keyed by previewToken */
  importPreviews: Record<
    string,
    {
      request: ImportPreviewRequest;
      result: ImportPreviewResult;
    }
  >;
}

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  active: 'Active',
  invalid: 'Invalid',
  bounced: 'Bounced',
  unsubscribed: 'Unsubscribed',
};

export const CUSTOM_FIELD_TYPE_LABELS: Record<CustomFieldType, string> = {
  text: 'Text',
  number: 'Number',
  date: 'Date',
  single_select: 'Single Select',
};

export const IMPORT_STATUS_LABELS: Record<ImportStatus, string> = {
  pending: 'Pending',
  processing: 'Processing',
  completed: 'Completed',
  partially_imported: 'Partially Imported',
  failed: 'Failed',
};
