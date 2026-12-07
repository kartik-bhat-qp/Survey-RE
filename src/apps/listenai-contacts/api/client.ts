import { MOCK_API_DELAY_MS } from '@listenai-contacts/constants/appConstants';
import {
  DEFAULT_FIELD_AGENT_POOL_LIST_ID,
  DEFAULT_FIELD_AGENT_POOL_LIST_NAME,
  DEFAULT_RESPONDENTS_LIST_ID,
  DEFAULT_RESPONDENTS_LIST_NAME,
  defaultListIdForPurpose,
  defaultListNameForPurpose,
} from '@listenai-contacts/constants/lists';
import { ApiError } from '@listenai-contacts/api/errors';
import {
  getDemoUser,
  getState,
  mutate,
  nextId,
  syncListCounts,
} from '@listenai-contacts/data/mock-store';
import { isValidEmail, normalizeToE164 } from '@listenai-contacts/lib/phone';
import { slugifyFieldKey } from '@listenai-contacts/lib/slug';
import type {
  Contact,
  ContactImport,
  ContactList,
  ContactListPurpose,
  ContactPoolType,
  ContactStatus,
  CustomField,
  CustomFieldType,
  DuplicateHandling,
  ImportCommitRequest,
  ImportCommitResult,
  ImportColumnMapping,
  ImportPreviewRequest,
  ImportPreviewResult,
  CollectorStudy,
} from '@listenai-contacts/types/models';

function poolTypeForPurpose(purpose: ContactListPurpose): ContactPoolType {
  return purpose === 'field_agent_pool' ? 'field_agent' : 'respondent';
}

function normalizePoolType(value: string | undefined | null): ContactPoolType {
  if (value === 'field_agent' || value === 'worker') return 'field_agent';
  return 'respondent';
}

async function delay(ms = MOCK_API_DELAY_MS): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso(): string {
  return new Date().toISOString();
}

function requireList(listId: string): ContactList {
  const list = getState().lists.find((item) => item.id === listId);
  if (!list) {
    throw new ApiError(404, 'Contact list not found.', { code: 'list_not_found' });
  }
  return list;
}

function mapContactRow(
  headers: string[],
  row: string[],
  mappings: ImportColumnMapping[],
): {
  name: string;
  email: string;
  phone: string;
  company: string | null;
  role: string | null;
  status: ContactStatus;
  customFieldValues: Record<string, string>;
  newFields: { key: string; label: string }[];
} {
  const valueFor = (header: string) => {
    const idx = headers.indexOf(header);
    return idx >= 0 ? (row[idx] ?? '').trim() : '';
  };

  let name = '';
  let email = '';
  let phone = '';
  let company: string | null = null;
  let role: string | null = null;
  let status: ContactStatus = 'active';
  const customFieldValues: Record<string, string> = {};
  const newFields: { key: string; label: string }[] = [];

  for (const mapping of mappings) {
    const raw = valueFor(mapping.csvHeader);
    if (mapping.target === 'ignore' || !mapping.target) continue;

    if (mapping.target.startsWith('create:')) {
      const label = mapping.newFieldLabel?.trim() || mapping.target.slice('create:'.length);
      const key = slugifyFieldKey(label);
      if (key) {
        newFields.push({ key, label });
        if (raw) customFieldValues[key] = raw;
      }
      continue;
    }

    if (mapping.target.startsWith('custom:')) {
      const key = mapping.target.slice('custom:'.length);
      if (raw) customFieldValues[key] = raw;
      continue;
    }

    switch (mapping.target) {
      case 'email':
        email = raw;
        break;
      case 'name':
        name = raw;
        break;
      case 'phone':
        phone = normalizeToE164(raw);
        break;
      case 'company':
        company = raw || null;
        break;
      case 'role':
        role = raw || null;
        break;
      case 'status': {
        const normalized = raw.toLowerCase().replace(/\s+/g, '_');
        if (
          normalized === 'active' ||
          normalized === 'invalid' ||
          normalized === 'bounced' ||
          normalized === 'unsubscribed'
        ) {
          status = normalized;
        }
        break;
      }
      default:
        break;
    }
  }

  return { name, email, phone, company, role, status, customFieldValues, newFields };
}

// ── Contact lists ──────────────────────────────────────────────────────────

function ensureDefaultListForPurpose(purpose: ContactListPurpose): void {
  const id = defaultListIdForPurpose(purpose);
  const existing = getState().lists.find((list) => list.id === id);
  if (existing) {
    mutate((draft) => {
      const target = draft.lists.find((list) => list.id === id);
      if (!target) return;
      target.isDefault = true;
      target.purpose = purpose;
      if (!target.name) target.name = defaultListNameForPurpose(purpose);
    });
    return;
  }

  const user = getDemoUser();
  const createdAt = nowIso();
  const description =
    purpose === 'field_agent_pool'
      ? 'Default Field agent pool. People you may invite to Field Team when you need more collectors.'
      : 'Default respondents list. Predefined people to assign on Assigned projects.';

  mutate((draft) => {
    draft.lists.unshift({
      id,
      userId: user.id,
      name: defaultListNameForPurpose(purpose),
      description,
      contactCount: draft.contacts.filter((c) => c.contactListId === id).length,
      customFieldCount: 0,
      lastUsedInCollectorAt: null,
      createdByUserId: user.id,
      createdByName: 'System',
      createdAt,
      updatedAt: createdAt,
      purpose,
      isDefault: true,
    });
  });
}

function ensureDefaultLists(): void {
  // Contacts are predefined respondents only for now.
  // Field agent pool / capacity bench will live on Field Team later.
  ensureDefaultListForPurpose('respondents');
  mutate((draft) => {
    draft.lists.forEach((list) => {
      if (!list.purpose || list.purpose === 'field_agent_pool') {
        list.purpose = 'respondents';
      }
    });
    // Drop any legacy field-agent-pool default list from older seeds.
    draft.lists = draft.lists.filter(
      (list) => list.id !== DEFAULT_FIELD_AGENT_POOL_LIST_ID,
    );
    draft.contacts = draft.contacts.filter(
      (contact) => contact.contactListId !== DEFAULT_FIELD_AGENT_POOL_LIST_ID,
    );
    draft.contacts.forEach((contact) => {
      contact.poolType = 'respondent';
    });
  });
}

export async function listContactLists(
  purpose?: ContactListPurpose,
): Promise<ContactList[]> {
  await delay();
  ensureDefaultLists();
  return [...getState().lists]
    .filter((list) => (purpose ? list.purpose === purpose : true))
    .sort((a, b) => {
      if (a.isDefault && !b.isDefault) return -1;
      if (!a.isDefault && b.isDefault) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
}

export async function getContactList(listId: string): Promise<ContactList> {
  await delay();
  ensureDefaultLists();
  return { ...requireList(listId) };
}

export async function createContactList(input: {
  name: string;
  description?: string;
  purpose: ContactListPurpose;
}): Promise<ContactList> {
  await delay();
  ensureDefaultLists();
  const name = input.name.trim();
  if (!name) {
    throw new ApiError(400, 'List name is required.', {
      code: 'validation_error',
      fieldErrors: { name: 'List name is required.' },
    });
  }

  const user = getDemoUser();
  const created: ContactList = {
    id: nextId('clist'),
    userId: user.id,
    name: name.slice(0, 128),
    description: (input.description ?? '').trim().slice(0, 500),
    contactCount: 0,
    customFieldCount: 0,
    lastUsedInCollectorAt: null,
    createdByUserId: user.id,
    createdByName: user.name,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    purpose: input.purpose,
  };

  mutate((draft) => {
    draft.lists.unshift(created);
  });

  return { ...created };
}

export async function updateContactList(
  listId: string,
  input: { name?: string; description?: string },
): Promise<ContactList> {
  await delay();
  requireList(listId);

  if (input.name !== undefined && !input.name.trim()) {
    throw new ApiError(400, 'List name is required.', {
      code: 'validation_error',
      fieldErrors: { name: 'List name is required.' },
    });
  }

  let updated: ContactList | null = null;
  mutate((draft) => {
    const target = draft.lists.find((item) => item.id === listId);
    if (!target) return;
    if (input.name !== undefined) {
      target.name = input.name.trim().slice(0, 128);
    }
    if (input.description !== undefined) {
      target.description = input.description.trim().slice(0, 500);
    }
    target.updatedAt = nowIso();
    updated = { ...target };
  });

  if (!updated) {
    throw new ApiError(404, 'Contact list not found.', { code: 'list_not_found' });
  }
  return updated;
}

export async function deleteContactList(listId: string): Promise<void> {
  await delay();
  const list = requireList(listId);
  if (
    list.isDefault ||
    list.id === DEFAULT_RESPONDENTS_LIST_ID ||
    list.id === DEFAULT_FIELD_AGENT_POOL_LIST_ID
  ) {
    throw new ApiError(400, 'The default contact list cannot be deleted.', {
      code: 'default_list_protected',
    });
  }
  mutate((draft) => {
    draft.lists = draft.lists.filter((item) => item.id !== listId);
    draft.contacts = draft.contacts.filter((item) => item.contactListId !== listId);
    draft.fields = draft.fields.filter((item) => item.contactListId !== listId);
    draft.imports = draft.imports.filter((item) => item.contactListId !== listId);
  });
}

export function getDefaultContactListId(
  purpose: ContactListPurpose = 'respondents',
): string {
  ensureDefaultLists();
  return defaultListIdForPurpose(purpose);
}

export function getDefaultContactListMeta(
  purpose: ContactListPurpose = 'respondents',
): { id: string; name: string; purpose: ContactListPurpose } {
  const id = getDefaultContactListId(purpose);
  const list = getState().lists.find((item) => item.id === id);
  return {
    id,
    name: list?.name ?? defaultListNameForPurpose(purpose),
    purpose,
  };
}

function placeholderEmailForDefaultList(name: string, phone: string): string {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 40) || 'contact';
  const digits = phone.replace(/\D/g, '').slice(-10) || String(Date.now()).slice(-8);
  return `${slug}.${digits}@field.local`;
}

/**
 * Mirror contacts onto the Default list for a purpose (respondents by default).
 * Lists are never shared across flows.
 */
export function ensureContactsOnDefaultList(
  rows: Array<{
    name: string;
    email?: string | null;
    phone?: string | null;
  }>,
  purpose: ContactListPurpose = 'respondents',
): { added: number; skipped: number } {
  ensureDefaultLists();
  const listId = getDefaultContactListId(purpose);
  const poolType = poolTypeForPurpose(purpose);
  let added = 0;
  let skipped = 0;

  mutate((draft) => {
    const existingOnDefault = draft.contacts.filter((c) => c.contactListId === listId);
    const byEmail = new Map(existingOnDefault.map((c) => [c.email.toLowerCase(), c]));
    const byPhone = new Map(
      existingOnDefault
        .filter((c) => c.phone.replace(/\D/g, '').length > 0)
        .map((c) => [c.phone.replace(/\D/g, ''), c]),
    );

    rows.forEach((row) => {
      const name = row.name.trim();
      if (!name) {
        skipped += 1;
        return;
      }

      const phone = normalizeToE164(row.phone);
      const phoneDigits = phone.replace(/\D/g, '');
      let email = (row.email ?? '').trim().toLowerCase();
      if (email && !isValidEmail(email)) {
        email = '';
      }
      if (!email) {
        email = placeholderEmailForDefaultList(name, phone);
      }

      const existing = byEmail.get(email) ?? (phoneDigits ? byPhone.get(phoneDigits) : undefined);
      if (existing) {
        existing.poolType = poolType;
        existing.updatedAt = nowIso();
        skipped += 1;
        return;
      }

      const created: Contact = {
        id: nextId('c'),
        contactListId: listId,
        name: name.slice(0, 128),
        email,
        phone,
        company: null,
        role: null,
        status: 'active',
        poolType,
        customFieldValues: {},
        lastInvitedAt: null,
        lastCompletedInterviewAt: null,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };

      draft.contacts.unshift(created);
      byEmail.set(email, created);
      if (phoneDigits) byPhone.set(phoneDigits, created);
      added += 1;
    });

    syncListCounts(listId);
  });

  return { added, skipped };
}

// ── Contacts ───────────────────────────────────────────────────────────────

export async function listContacts(
  listId: string,
  params?: {
    search?: string;
    status?: ContactStatus | 'all';
  },
): Promise<Contact[]> {
  await delay();
  const list = requireList(listId);

  const search = params?.search?.trim().toLowerCase() ?? '';
  const status = params?.status ?? 'all';
  const listPool = poolTypeForPurpose(list.purpose ?? 'respondents');

  return getState()
    .contacts.filter((contact) => {
      if (contact.contactListId !== listId) return false;
      if (status !== 'all' && contact.status !== status) return false;
      if (!search) return true;
      const haystack = [contact.name, contact.email, contact.company ?? '']
        .join(' ')
        .toLowerCase();
      return haystack.includes(search);
    })
    .map((contact) => ({
      ...contact,
      poolType: normalizePoolType(contact.poolType) || listPool,
      customFieldValues: { ...contact.customFieldValues },
    }));
}

export async function createContact(
  listId: string,
  input: {
    name: string;
    email: string;
    phone?: string;
    company?: string | null;
    role?: string | null;
    status?: ContactStatus;
    customFieldValues?: Record<string, string>;
  },
): Promise<Contact> {
  await delay();
  const list = requireList(listId);

  const name = input.name.trim();
  const email = input.email.trim();
  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = 'Name is required.';
  if (!email) fieldErrors.email = 'Email is required.';
  else if (!isValidEmail(email)) fieldErrors.email = 'Enter a valid email address.';
  if (Object.keys(fieldErrors).length > 0) {
    throw new ApiError(400, 'Validation failed.', {
      code: 'validation_error',
      fieldErrors,
    });
  }

  const created: Contact = {
    id: nextId('c'),
    contactListId: listId,
    name: name.slice(0, 128),
    email,
    phone: normalizeToE164(input.phone),
    company: input.company?.trim() || null,
    role: input.role?.trim() || null,
    status: input.status ?? 'active',
    poolType: poolTypeForPurpose(list.purpose ?? 'respondents'),
    customFieldValues: { ...(input.customFieldValues ?? {}) },
    lastInvitedAt: null,
    lastCompletedInterviewAt: null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  mutate((draft) => {
    draft.contacts.unshift(created);
    syncListCounts(listId);
  });

  return { ...created, customFieldValues: { ...created.customFieldValues } };
}

export async function updateContact(
  listId: string,
  contactId: string,
  input: {
    name?: string;
    email?: string;
    phone?: string;
    company?: string | null;
    role?: string | null;
    status?: ContactStatus;
    customFieldValues?: Record<string, string>;
  },
): Promise<Contact> {
  await delay();
  const list = requireList(listId);

  let updated: Contact | null = null;
  mutate((draft) => {
    const target = draft.contacts.find(
      (item) => item.id === contactId && item.contactListId === listId,
    );
    if (!target) {
      throw new ApiError(404, 'Contact not found.', { code: 'contact_not_found' });
    }

    const fieldErrors: Record<string, string> = {};
    if (input.name !== undefined) {
      const name = input.name.trim();
      if (!name) fieldErrors.name = 'Name is required.';
      else target.name = name.slice(0, 128);
    }
    if (input.email !== undefined) {
      const email = input.email.trim();
      if (!email) fieldErrors.email = 'Email is required.';
      else if (!isValidEmail(email)) fieldErrors.email = 'Enter a valid email address.';
      else target.email = email;
    }
    if (Object.keys(fieldErrors).length > 0) {
      throw new ApiError(400, 'Validation failed.', {
        code: 'validation_error',
        fieldErrors,
      });
    }

    if (input.phone !== undefined) target.phone = normalizeToE164(input.phone);
    if (input.company !== undefined) target.company = input.company?.trim() || null;
    if (input.role !== undefined) target.role = input.role?.trim() || null;
    if (input.status !== undefined) target.status = input.status;
    target.poolType = poolTypeForPurpose(list.purpose ?? 'respondents');
    if (input.customFieldValues !== undefined) {
      target.customFieldValues = { ...input.customFieldValues };
    }
    target.updatedAt = nowIso();
    updated = {
      ...target,
      customFieldValues: { ...target.customFieldValues },
    };
  });

  if (!updated) {
    throw new ApiError(404, 'Contact not found.', { code: 'contact_not_found' });
  }
  return updated;
}

export async function deleteContact(listId: string, contactId: string): Promise<void> {
  await delay();
  requireList(listId);
  mutate((draft) => {
    const before = draft.contacts.length;
    draft.contacts = draft.contacts.filter(
      (item) => !(item.id === contactId && item.contactListId === listId),
    );
    if (draft.contacts.length === before) {
      throw new ApiError(404, 'Contact not found.', { code: 'contact_not_found' });
    }
    syncListCounts(listId);
  });
}

export async function bulkDeleteContacts(
  listId: string,
  contactIds: string[],
): Promise<{ deleted: number }> {
  await delay();
  requireList(listId);
  const idSet = new Set(contactIds);
  let deleted = 0;
  mutate((draft) => {
    const next = draft.contacts.filter((item) => {
      if (item.contactListId !== listId) return true;
      if (!idSet.has(item.id)) return true;
      deleted += 1;
      return false;
    });
    draft.contacts = next;
    syncListCounts(listId);
  });
  return { deleted };
}

export async function bulkUpdateContactStatus(
  listId: string,
  contactIds: string[],
  status: ContactStatus,
): Promise<{ updated: number }> {
  await delay();
  requireList(listId);
  const idSet = new Set(contactIds);
  let updated = 0;
  mutate((draft) => {
    draft.contacts.forEach((item) => {
      if (item.contactListId !== listId || !idSet.has(item.id)) return;
      item.status = status;
      item.updatedAt = nowIso();
      updated += 1;
    });
    syncListCounts(listId);
  });
  return { updated };
}

export async function exportContacts(listId: string, contactIds?: string[]): Promise<string> {
  await delay();
  requireList(listId);
  const idSet = contactIds ? new Set(contactIds) : null;
  const rows = getState().contacts.filter((item) => {
    if (item.contactListId !== listId) return false;
    if (idSet && !idSet.has(item.id)) return false;
    return true;
  });

  const header = ['name', 'email', 'phone', 'company', 'role', 'status'];
  const lines = [
    header.join(','),
    ...rows.map((row) =>
      [row.name, row.email, row.phone, row.company ?? '', row.role ?? '', row.status]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(','),
    ),
  ];
  return lines.join('\n');
}

// ── Fields ─────────────────────────────────────────────────────────────────

export async function listFields(listId: string): Promise<CustomField[]> {
  await delay();
  requireList(listId);
  return getState()
    .fields.filter((field) => field.contactListId === listId)
    .map((field) => ({ ...field, options: [...field.options] }));
}

export async function createField(
  listId: string,
  input: {
    label: string;
    key?: string;
    type: CustomFieldType;
    required?: boolean;
    options?: string[];
  },
): Promise<CustomField> {
  await delay();
  requireList(listId);

  const label = input.label.trim();
  if (!label) {
    // §9.1 — keep validation in drawer; do not throw users to /ui/error
    throw new ApiError(400, 'Label is required.', {
      code: 'validation_error',
      fieldErrors: { label: 'Label is required.' },
    });
  }

  const key = slugifyFieldKey(input.key?.trim() || label);
  if (!key) {
    throw new ApiError(400, 'Key is required.', {
      code: 'validation_error',
      fieldErrors: { key: 'Key is required.' },
    });
  }

  const exists = getState().fields.some(
    (field) => field.contactListId === listId && field.key === key,
  );
  if (exists) {
    throw new ApiError(400, 'A field with this key already exists.', {
      code: 'validation_error',
      fieldErrors: { key: 'A field with this key already exists.' },
    });
  }

  const options =
    input.type === 'single_select'
      ? (input.options ?? []).map((opt) => opt.trim()).filter(Boolean)
      : [];

  const created: CustomField = {
    id: nextId('cf'),
    contactListId: listId,
    label: label.slice(0, 64),
    key,
    type: input.type,
    required: Boolean(input.required),
    options,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  mutate((draft) => {
    draft.fields.push(created);
    syncListCounts(listId);
  });

  return { ...created, options: [...created.options] };
}

export async function updateField(
  listId: string,
  fieldId: string,
  input: {
    label?: string;
    key?: string;
    type?: CustomFieldType;
    required?: boolean;
    options?: string[];
  },
): Promise<CustomField> {
  await delay();
  requireList(listId);

  let updated: CustomField | null = null;
  mutate((draft) => {
    const target = draft.fields.find(
      (field) => field.id === fieldId && field.contactListId === listId,
    );
    if (!target) {
      throw new ApiError(404, 'Field not found.', { code: 'field_not_found' });
    }

    if (input.label !== undefined) {
      const label = input.label.trim();
      if (!label) {
        throw new ApiError(400, 'Label is required.', {
          code: 'validation_error',
          fieldErrors: { label: 'Label is required.' },
        });
      }
      target.label = label.slice(0, 64);
    }

    if (input.key !== undefined) {
      const key = slugifyFieldKey(input.key);
      if (!key) {
        throw new ApiError(400, 'Key is required.', {
          code: 'validation_error',
          fieldErrors: { key: 'Key is required.' },
        });
      }
      const clash = draft.fields.some(
        (field) =>
          field.contactListId === listId && field.id !== fieldId && field.key === key,
      );
      if (clash) {
        throw new ApiError(400, 'A field with this key already exists.', {
          code: 'validation_error',
          fieldErrors: { key: 'A field with this key already exists.' },
        });
      }
      if (key !== target.key) {
        draft.contacts.forEach((contact) => {
          if (contact.contactListId !== listId) return;
          if (Object.prototype.hasOwnProperty.call(contact.customFieldValues, target.key)) {
            contact.customFieldValues[key] = contact.customFieldValues[target.key];
            delete contact.customFieldValues[target.key];
          }
        });
        target.key = key;
      }
    }

    if (input.type !== undefined) target.type = input.type;
    if (input.required !== undefined) target.required = input.required;
    if (input.options !== undefined || input.type === 'single_select') {
      const type = input.type ?? target.type;
      target.options =
        type === 'single_select'
          ? (input.options ?? target.options).map((opt) => opt.trim()).filter(Boolean)
          : [];
    }

    target.updatedAt = nowIso();
    updated = { ...target, options: [...target.options] };
    syncListCounts(listId);
  });

  if (!updated) {
    throw new ApiError(404, 'Field not found.', { code: 'field_not_found' });
  }
  return updated;
}

export async function deleteField(listId: string, fieldId: string): Promise<void> {
  await delay();
  requireList(listId);
  mutate((draft) => {
    const target = draft.fields.find(
      (field) => field.id === fieldId && field.contactListId === listId,
    );
    if (!target) {
      throw new ApiError(404, 'Field not found.', { code: 'field_not_found' });
    }
    const key = target.key;
    draft.fields = draft.fields.filter((field) => field.id !== fieldId);
    draft.contacts.forEach((contact) => {
      if (contact.contactListId !== listId) return;
      delete contact.customFieldValues[key];
    });
    syncListCounts(listId);
  });
}

// ── Imports ────────────────────────────────────────────────────────────────

export async function listImports(listId: string): Promise<ContactImport[]> {
  await delay();
  requireList(listId);
  return getState()
    .imports.filter((item) => item.contactListId === listId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((item) => ({
      ...item,
      invalidRowDetails: item.invalidRowDetails
        ? item.invalidRowDetails.map((row) => ({ ...row }))
        : undefined,
    }));
}

export async function previewImport(
  request: ImportPreviewRequest,
): Promise<ImportPreviewResult> {
  await delay(400);
  requireList(request.contactListId);

  const existingEmails = new Set(
    getState()
      .contacts.filter((contact) => contact.contactListId === request.contactListId)
      .map((contact) => contact.email.toLowerCase()),
  );

  let validContacts = 0;
  let duplicateRows = 0;
  const invalidRowDetails: ImportPreviewResult['invalidRowDetails'] = [];

  request.rows.forEach((row, index) => {
    const mapped = mapContactRow(request.headers, row, request.mappings);
    const rowNumber = index + 2; // header is row 1
    if (!mapped.email || !isValidEmail(mapped.email)) {
      invalidRowDetails.push({
        rowNumber,
        email: mapped.email || null,
        rawValue: mapped.email || '(empty)',
        reason: 'Invalid email format',
      });
      return;
    }
    if (existingEmails.has(mapped.email.toLowerCase())) {
      duplicateRows += 1;
      return;
    }
    validContacts += 1;
  });

  const previewToken = nextId('preview');
  const result: ImportPreviewResult = {
    totalRows: request.rows.length,
    validContacts,
    duplicateRows,
    invalidRows: invalidRowDetails.length,
    invalidRowDetails,
    previewToken,
  };

  mutate((draft) => {
    draft.importPreviews[previewToken] = { request, result };
  });

  return {
    ...result,
    invalidRowDetails: invalidRowDetails.map((row) => ({ ...row })),
  };
}

export async function commitImport(
  request: ImportCommitRequest,
): Promise<ImportCommitResult> {
  await delay(500);
  requireList(request.contactListId);

  const preview = getState().importPreviews[request.previewToken];
  if (!preview || preview.request.contactListId !== request.contactListId) {
    throw new ApiError(400, 'Import preview expired. Upload the file again.', {
      code: 'preview_expired',
    });
  }

  const { headers, rows, mappings, fileName } = preview.request;
  const duplicateHandling: DuplicateHandling = request.duplicateHandling;
  const user = getDemoUser();

  let importedRows = 0;
  let duplicateRows = 0;
  let invalidRows = 0;
  const invalidRowDetails: NonNullable<ContactImport['invalidRowDetails']> = [];
  const pendingNewFields = new Map<string, string>();

  mutate((draft) => {
    rows.forEach((row, index) => {
      const mapped = mapContactRow(headers, row, mappings);
      const rowNumber = index + 2;

      mapped.newFields.forEach((field) => {
        pendingNewFields.set(field.key, field.label);
      });

      if (!mapped.email || !isValidEmail(mapped.email)) {
        invalidRows += 1;
        invalidRowDetails.push({
          rowNumber,
          email: mapped.email || null,
          rawValue: mapped.email || '(empty)',
          reason: 'Invalid email format',
        });
        return;
      }

      const existing = draft.contacts.find(
        (contact) =>
          contact.contactListId === request.contactListId &&
          contact.email.toLowerCase() === mapped.email.toLowerCase(),
      );

      if (existing) {
        duplicateRows += 1;
        if (duplicateHandling === 'skip') return;
        if (duplicateHandling === 'create_if_unique') return;
        // update
        existing.name = mapped.name || existing.name;
        existing.phone = mapped.phone || existing.phone;
        existing.company = mapped.company ?? existing.company;
        existing.role = mapped.role ?? existing.role;
        existing.status = mapped.status;
        existing.customFieldValues = {
          ...existing.customFieldValues,
          ...mapped.customFieldValues,
        };
        existing.updatedAt = nowIso();
        importedRows += 1;
        return;
      }

      draft.contacts.unshift({
        id: nextId('c'),
        contactListId: request.contactListId,
        name: mapped.name || mapped.email,
        email: mapped.email,
        phone: mapped.phone,
        company: mapped.company,
        role: mapped.role,
        status: mapped.status,
        poolType: poolTypeForPurpose(
          draft.lists.find((item) => item.id === request.contactListId)?.purpose ??
            'respondents',
        ),
        customFieldValues: { ...mapped.customFieldValues },
        lastInvitedAt: null,
        lastCompletedInterviewAt: null,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
      importedRows += 1;
    });

    // §9.6 — create fields for "Create new custom field" mappings
    pendingNewFields.forEach((label, key) => {
      const exists = draft.fields.some(
        (field) => field.contactListId === request.contactListId && field.key === key,
      );
      if (exists) return;
      draft.fields.push({
        id: nextId('cf'),
        contactListId: request.contactListId,
        label,
        key,
        type: 'text',
        required: false,
        options: [],
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });
    });

    const importId = nextId('imp');
    const status =
      invalidRows > 0 || duplicateRows > 0 ? 'partially_imported' : 'completed';

    draft.imports.unshift({
      id: importId,
      contactListId: request.contactListId,
      fileName,
      uploadedByUserId: user.id,
      uploadedByName: user.name,
      totalRows: rows.length,
      importedRows,
      duplicateRows,
      invalidRows,
      status,
      errorSummary: invalidRows > 0 ? `${invalidRows} invalid email format` : null,
      createdAt: nowIso(),
      completedAt: nowIso(),
      hasInvalidRows: invalidRows > 0,
      invalidRowDetails,
    });

    delete draft.importPreviews[request.previewToken];
    syncListCounts(request.contactListId);
  });

  const latest = getState().imports[0];
  return {
    importId: latest.id,
    importedRows,
    duplicateRows,
    invalidRows,
  };
}

// ── Collector ──────────────────────────────────────────────────────────────

export async function listStudiesForCollector(): Promise<CollectorStudy[]> {
  await delay();
  return getState().studies.map((study) => ({ ...study }));
}

export async function useListInCollector(
  listId: string,
  studyId: string,
): Promise<{ collectorId: string; studyId: string }> {
  await delay();
  requireList(listId);
  const study = getState().studies.find((item) => item.id === studyId);
  if (!study) {
    throw new ApiError(404, 'Study not found.', { code: 'study_not_found' });
  }

  mutate((draft) => {
    const list = draft.lists.find((item) => item.id === listId);
    if (!list) return;
    list.lastUsedInCollectorAt = nowIso();
    list.updatedAt = nowIso();
  });

  return { collectorId: nextId('collector'), studyId };
}
