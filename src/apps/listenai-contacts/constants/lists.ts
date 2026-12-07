import type { ContactListPurpose } from '@listenai-contacts/types/models';

/** Default list for predefined survey contacts (respondents). */
export const DEFAULT_RESPONDENTS_LIST_ID = 'clist-default';
export const DEFAULT_RESPONDENTS_LIST_NAME = 'Default';

/**
 * Reserved for a future Field Team capacity bench.
 * Not used by Contacts UI right now.
 */
export const DEFAULT_FIELD_AGENT_POOL_LIST_ID = 'clist-default-field-agents';
export const DEFAULT_FIELD_AGENT_POOL_LIST_NAME = 'Default';

/** @deprecated Use DEFAULT_RESPONDENTS_LIST_ID */
export const DEFAULT_CONTACT_LIST_ID = DEFAULT_RESPONDENTS_LIST_ID;
/** @deprecated Use DEFAULT_RESPONDENTS_LIST_NAME */
export const DEFAULT_CONTACT_LIST_NAME = DEFAULT_RESPONDENTS_LIST_NAME;

export const LIST_PURPOSE_LABEL: Record<ContactListPurpose, string> = {
  respondents: 'Contacts',
  field_agent_pool: 'Field agent pool',
};

export function defaultListIdForPurpose(purpose: ContactListPurpose): string {
  return purpose === 'field_agent_pool'
    ? DEFAULT_FIELD_AGENT_POOL_LIST_ID
    : DEFAULT_RESPONDENTS_LIST_ID;
}

export function defaultListNameForPurpose(purpose: ContactListPurpose): string {
  return purpose === 'field_agent_pool'
    ? DEFAULT_FIELD_AGENT_POOL_LIST_NAME
    : DEFAULT_RESPONDENTS_LIST_NAME;
}
