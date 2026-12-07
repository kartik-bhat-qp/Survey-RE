'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import { createContact, isApiError, updateContact } from '@listenai-contacts/api';
import type { Contact } from '@listenai-contacts/types/models';

import styles from './AddContactModal.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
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

interface AddContactModalProps {
  open: boolean;
  listId: string;
  contact?: Contact | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (contact: Contact) => void;
}

export function AddContactModal({
  open,
  listId,
  contact = null,
  onOpenChange,
  onSaved,
}: AddContactModalProps) {
  const isEdit = Boolean(contact);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(contact?.name ?? '');
    setEmail(contact?.email ?? '');
    setPhone(contact?.phone ?? '');
    setCompany(contact?.company ?? '');
    setRole(contact?.role ?? '');
    setErrors({});
    setSaving(false);
  }, [open, contact]);

  const handleSave = async () => {
    setSaving(true);
    setErrors({});
    try {
      const saved =
        isEdit && contact
          ? await updateContact(listId, contact.id, {
              name,
              email,
              phone,
              company,
              role,
            })
          : await createContact(listId, {
              name,
              email,
              phone,
              company,
              role,
            });
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      if (isApiError(error) && error.fieldErrors) {
        setErrors({
          name: error.fieldErrors.name,
          email: error.fieldErrors.email,
        });
      } else {
        setErrors({ form: 'Could not save contact. Try again.' });
      }
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <WuModal open={open} onOpenChange={onOpenChange} color="primary" size="lg" maxWidth={520}>
      <WuModalHeader>{isEdit ? 'Edit Contact' : 'Add Contact'}</WuModalHeader>
      <WuModalContent>
        <div className={styles.form}>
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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name ? <p className={styles.fieldError}>{errors.name}</p> : null}
              </div>
            }
          />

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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email ? <p className={styles.fieldError}>{errors.email}</p> : null}
              </div>
            }
          />

          <div className={styles.row}>
            <WuFormGroup
              Label={<WuLabel>Phone</WuLabel>}
              Input={
                <WuInput
                  variant="outlined"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              }
            />
            <WuFormGroup
              Label={<WuLabel>Company</WuLabel>}
              Input={
                <WuInput
                  variant="outlined"
                  placeholder="Optional"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              }
            />
          </div>

          <WuFormGroup
            Label={<WuLabel>Role / title</WuLabel>}
            Input={
              <WuInput
                variant="outlined"
                placeholder="Optional"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            }
          />

          <p className={styles.helper}>
            Predefined contact for Assigned projects. Assign them to a field agent when you set up
            the project.
          </p>

          {errors.form ? <p className={styles.fieldError}>{errors.form}</p> : null}
        </div>
      </WuModalContent>
      <WuModalFooter style={{ display: 'flex', gap: 8 }}>
        <WuModalClose variant="outline">Cancel</WuModalClose>
        <WuButton variant="primary" disabled={saving} onClick={() => void handleSave()}>
          {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Save Contact'}
        </WuButton>
      </WuModalFooter>
    </WuModal>
  );
}
