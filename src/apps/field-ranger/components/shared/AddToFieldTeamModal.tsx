'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import {
  WuButton,
  WuModal,
  WuModalClose,
  WuModalContent,
  WuModalFooter,
  WuModalHeader,
  useWuShowToast,
} from '@field-ranger/lib/wick';
import { addAgent, delay } from '@field-ranger/data/mock-store';
import type { Agent, AgentOrgRole } from '@field-ranger/types/models';

import styles from './AddToFieldTeamModal.module.css';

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

const ROLE_OPTIONS: {
  value: AgentOrgRole;
  title: string;
  description: string;
}[] = [
  {
    value: 'FIELD_AGENT',
    title: 'Field agent',
    description: 'Collects responses in the mobile app',
  },
  {
    value: 'QC_REVIEWER',
    title: 'QC reviewer',
    description: 'Reviews responses and AI verdicts',
  },
];

type AddPhase = 'form' | 'syncing' | 'sync_failed' | 'sync_done';

interface AddToFieldTeamModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Prefill / default role. @default FIELD_AGENT */
  defaultRole?: AgentOrgRole;
  /** Optional prefill (e.g. name / email / phone). */
  initialValues?: { name?: string; email?: string; phone?: string } | null;
  /** Called after a successful invite (sync done). */
  onInvited?: (agent: Agent) => void;
}

export function AddToFieldTeamModal({
  open,
  onOpenChange,
  defaultRole = 'FIELD_AGENT',
  initialValues = null,
  onInvited,
}: AddToFieldTeamModalProps) {
  const { showToast } = useWuShowToast();
  const [phase, setPhase] = useState<AddPhase>('form');
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<AgentOrgRole>(defaultRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!open) return;
    setPhase('form');
    setBusy(false);
    setRole(defaultRole);
    setName(initialValues?.name ?? '');
    setEmail(initialValues?.email ?? '');
    setPhone(initialValues?.phone ?? '');
  }, [open, defaultRole, initialValues]);

  const canSubmit = Boolean(name.trim() && email.trim()) && !busy;

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen && busy && phase === 'syncing') return;
    onOpenChange(nextOpen);
  };

  const sendInvite = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setPhase('syncing');
    await delay(600);
    const qpSyncFailed = email.toLowerCase().includes('fail');
    const agent = addAgent(
      {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        roles: [role],
      },
      qpSyncFailed,
    );
    if (qpSyncFailed) {
      setPhase('sync_failed');
      setBusy(false);
      return;
    }
    setPhase('sync_done');
    setBusy(false);
    showToast({ message: 'Invitation sent', variant: 'success' });
    onInvited?.(agent);
  };

  if (!open) return null;

  return (
    <WuModal
      open={open}
      onOpenChange={handleClose}
      color="primary"
      size="lg"
      maxWidth={560}
    >
      <WuModalHeader>Add to Field Team</WuModalHeader>
      <WuModalContent>
        {phase === 'form' ? (
          <div className={styles.form}>
            <p className={styles.subtitle}>We&apos;ll email them how to sign in.</p>

            <div className={styles.field}>
              <WuLabel>Role</WuLabel>
              <div className={styles.roleGrid} role="radiogroup" aria-label="Role">
                {ROLE_OPTIONS.map((opt) => {
                  const selected = role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`${styles.roleCard} ${selected ? styles.roleCardSelected : ''}`}
                      onClick={() => setRole(opt.value)}
                    >
                      <span className={styles.roleTitle}>{opt.title}</span>
                      <span className={styles.roleDesc}>{opt.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <WuFormGroup
              Label={<WuLabel>Full name</WuLabel>}
              Input={
                <WuInput
                  variant="outlined"
                  placeholder="Priya Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              }
            />

            <div className={styles.contactRow}>
              <WuFormGroup
                Label={<WuLabel>Work email</WuLabel>}
                Input={
                  <WuInput
                    variant="outlined"
                    placeholder="name@agency.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                }
              />
              <WuFormGroup
                Label={<WuLabel>Phone (optional)</WuLabel>}
                Input={
                  <WuInput
                    variant="outlined"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                }
              />
            </div>
          </div>
        ) : null}

        {phase === 'syncing' ? (
          <p className={styles.statusPending}>Creating QuestionPro subaccount…</p>
        ) : null}
        {phase === 'sync_failed' ? (
          <p className={styles.statusFailed}>
            QP sync failed. Try again with a different email, or use an email without “fail”.
          </p>
        ) : null}
        {phase === 'sync_done' ? (
          <p className={styles.statusPending}>Subaccount created. Invitation email sent.</p>
        ) : null}
      </WuModalContent>
      <WuModalFooter style={{ display: 'flex', gap: 8 }}>
        {phase === 'form' ? (
          <>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton variant="primary" disabled={!canSubmit} onClick={() => void sendInvite()}>
              {busy ? 'Please wait...' : 'Send invite'}
            </WuButton>
          </>
        ) : phase === 'sync_failed' ? (
          <>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton
              variant="primary"
              onClick={() => {
                setPhase('form');
                setBusy(false);
              }}
            >
              Try again
            </WuButton>
          </>
        ) : (
          <WuButton variant="primary" onClick={() => onOpenChange(false)}>
            Done
          </WuButton>
        )}
      </WuModalFooter>
    </WuModal>
  );
}
