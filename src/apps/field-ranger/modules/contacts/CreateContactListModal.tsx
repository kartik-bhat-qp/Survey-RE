'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';

import {
  createContact,
  createContactList,
  getDefaultContactListId,
  isApiError,
} from '@listenai-contacts/api';
import type { Contact, ContactList } from '@listenai-contacts/types/models';

import styles from './CreateContactListModal.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
  { ssr: false },
);
const WuFormGroup = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuFormGroup })),
  { ssr: false },
);
const WuLabel = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuLabel })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);
const WuModal = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModal })),
  { ssr: false },
);
const WuModalHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalHeader })),
  { ssr: false },
);
const WuModalContent = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalContent })),
  { ssr: false },
);
const WuModalFooter = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalFooter })),
  { ssr: false },
);
const WuModalClose = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalClose })),
  { ssr: false },
);

type CreateMode = 'contact' | 'list';
type ListOption = { value: string; label: string };

export type CreateContactsResult =
  | { kind: 'list'; list: ContactList }
  | { kind: 'contact'; list: ContactList; contact: Contact };

interface CreateContactListModalProps {
  open: boolean;
  lists: ContactList[];
  onOpenChange: (open: boolean) => void;
  onCreated: (result: CreateContactsResult) => void;
}

export function CreateContactListModal({
  open,
  lists,
  onOpenChange,
  onCreated,
}: CreateContactListModalProps) {
  const [mode, setMode] = useState<CreateMode>('contact');
  const [listName, setListName] = useState('');
  const [listDescription, setListDescription] = useState('');
  const [listError, setListError] = useState<string | null>(null);

  const [listOption, setListOption] = useState<ListOption | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactErrors, setContactErrors] = useState<{
    list?: string;
    name?: string;
    email?: string;
    form?: string;
  }>({});
  const [saving, setSaving] = useState(false);

  const listOptions = useMemo(() => {
    const sorted = [...lists].sort((a, b) => {
      if (a.isDefault && !b.isDefault) return -1;
      if (!a.isDefault && b.isDefault) return 1;
      return a.name.localeCompare(b.name);
    });
    return sorted.map((list) => ({
      value: list.id,
      label: list.isDefault ? `${list.name} (default)` : list.name,
    }));
  }, [lists]);

  const defaultListOption = useMemo(() => {
    const defaultId = getDefaultContactListId('respondents');
    return listOptions.find((option) => option.value === defaultId) ?? listOptions[0] ?? null;
  }, [listOptions]);

  useEffect(() => {
    if (!open) return;
    setMode('contact');
    setListName('');
    setListDescription('');
    setListError(null);
    setListOption(defaultListOption);
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setContactErrors({});
    setSaving(false);
  }, [open, defaultListOption]);

  const createList = async () => {
    const trimmed = listName.trim();
    if (!trimmed) {
      setListError('List name is required.');
      return;
    }
    setListError(null);
    setSaving(true);
    try {
      const list = await createContactList({
        name: trimmed,
        description: listDescription,
        purpose: 'respondents',
      });
      onCreated({ kind: 'list', list });
      onOpenChange(false);
    } catch (error) {
      if (isApiError(error) && error.fieldErrors?.name) {
        setListError(error.fieldErrors.name);
      } else {
        setListError('Unable to create list. Try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const createContactOnList = async () => {
    setContactErrors({});
    const name = contactName.trim();
    const email = contactEmail.trim();

    if (!name) {
      setContactErrors({ name: 'Name is required.' });
      return;
    }
    if (!email) {
      setContactErrors({ email: 'Email is required.' });
      return;
    }

    setSaving(true);
    try {
      const selectedId = listOption?.value ?? getDefaultContactListId('respondents');
      const targetList = lists.find((list) => list.id === selectedId) ?? null;
      if (!targetList) {
        setContactErrors({ list: 'Choose a contact list.' });
        setSaving(false);
        return;
      }

      const contact = await createContact(targetList.id, {
        name,
        email,
        phone: contactPhone,
      });
      onCreated({ kind: 'contact', list: targetList, contact });
      onOpenChange(false);
    } catch (error) {
      if (isApiError(error) && error.fieldErrors) {
        setContactErrors({
          name: error.fieldErrors.name,
          email: error.fieldErrors.email,
        });
      } else {
        setContactErrors({ form: 'Unable to add contact. Try again.' });
      }
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <WuModal open={open} onOpenChange={onOpenChange} color="primary" size="lg" maxWidth={560}>
      <WuModalHeader>Create</WuModalHeader>
      <WuModalContent>
        <div className={styles.form}>
          <div className={styles.modeTabs} role="tablist" aria-label="Create type">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'contact'}
              className={`${styles.modeTab} ${mode === 'contact' ? styles.modeTabActive : ''}`}
              onClick={() => setMode('contact')}
            >
              Add contact
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'list'}
              className={`${styles.modeTab} ${mode === 'list' ? styles.modeTabActive : ''}`}
              onClick={() => setMode('list')}
            >
              Create list
            </button>
          </div>

          {mode === 'list' ? (
            <>
              <WuFormGroup
                Label={
                  <WuLabel>
                    List name <span className={styles.required}>*</span>
                  </WuLabel>
                }
                Input={
                  <div>
                    <WuInput
                      variant="outlined"
                      placeholder="e.g. Kothrud Household Panel"
                      value={listName}
                      onChange={(e) => {
                        setListName(e.target.value);
                        if (listError) setListError(null);
                      }}
                    />
                    {listError ? <p className={styles.fieldError}>{listError}</p> : null}
                  </div>
                }
              />
              <WuFormGroup
                Label={<WuLabel>Description</WuLabel>}
                Input={
                  <WuTextarea
                    variant="outlined"
                    placeholder="Optional description..."
                    rows={3}
                    value={listDescription}
                    onChange={(e) => setListDescription(e.target.value)}
                  />
                }
              />
              <p className={styles.helper}>
                Use this list for predefined contacts you will assign to field agents on Assigned
                projects.
              </p>
            </>
          ) : (
            <>
              <WuFormGroup
                Label={
                  <WuLabel>
                    Contact list <span className={styles.required}>*</span>
                  </WuLabel>
                }
                Input={
                  <div>
                    <WuSelect
                      data={listOptions}
                      accessorKey={{ value: 'value', label: 'label' }}
                      value={listOption}
                      onSelect={(option) => {
                        if (
                          option &&
                          typeof option === 'object' &&
                          !Array.isArray(option) &&
                          'value' in option
                        ) {
                          setListOption(option as ListOption);
                          if (contactErrors.list) {
                            setContactErrors((prev) => ({ ...prev, list: undefined }));
                          }
                        }
                      }}
                      placeholder="Select a list"
                    />
                    {contactErrors.list ? (
                      <p className={styles.fieldError}>{contactErrors.list}</p>
                    ) : (
                      <p className={styles.helper}>
                        Defaults to Default. Choosing another list saves only there.
                      </p>
                    )}
                  </div>
                }
              />

              <WuFormGroup
                Label={
                  <WuLabel>
                    Full name <span className={styles.required}>*</span>
                  </WuLabel>
                }
                Input={
                  <div>
                    <WuInput
                      variant="outlined"
                      placeholder="Priya Sharma"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                    />
                    {contactErrors.name ? (
                      <p className={styles.fieldError}>{contactErrors.name}</p>
                    ) : null}
                  </div>
                }
              />

              <div className={styles.row}>
                <WuFormGroup
                  Label={
                    <WuLabel>
                      Email <span className={styles.required}>*</span>
                    </WuLabel>
                  }
                  Input={
                    <div>
                      <WuInput
                        variant="outlined"
                        placeholder="name@example.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                      />
                      {contactErrors.email ? (
                        <p className={styles.fieldError}>{contactErrors.email}</p>
                      ) : null}
                    </div>
                  }
                />
                <WuFormGroup
                  Label={<WuLabel>Phone</WuLabel>}
                  Input={
                    <WuInput
                      variant="outlined"
                      placeholder="+91 98765 43210"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                    />
                  }
                />
              </div>

              {contactErrors.form ? (
                <p className={styles.fieldError}>{contactErrors.form}</p>
              ) : (
                <p className={styles.helper}>
                  Saved as a predefined contact. Assign them to a field agent when you set up an
                  Assigned project.
                </p>
              )}
            </>
          )}
        </div>
      </WuModalContent>
      <WuModalFooter style={{ display: 'flex', gap: 8 }}>
        <WuModalClose variant="outline">Cancel</WuModalClose>
        {mode === 'list' ? (
          <WuButton variant="primary" disabled={saving} onClick={() => void createList()}>
            {saving ? 'Creating…' : 'Create List'}
          </WuButton>
        ) : (
          <WuButton
            variant="primary"
            disabled={saving}
            onClick={() => void createContactOnList()}
          >
            {saving ? 'Saving…' : 'Add contact'}
          </WuButton>
        )}
      </WuModalFooter>
    </WuModal>
  );
}
