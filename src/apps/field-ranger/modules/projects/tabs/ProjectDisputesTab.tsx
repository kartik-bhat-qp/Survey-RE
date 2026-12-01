'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { Card } from '@field-ranger/components/shared/Card';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { delay, resolveDispute } from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';

import styles from './ProjectDisputesTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
  { ssr: false },
);

const REASON_LABEL: Record<string, string> = {
  GPS_OUTSIDE_AREA: 'GPS outside area',
  GPS_MISSING: 'GPS missing',
  AUDIO_MISSING: 'Audio missing',
  AUDIO_INVALID: 'Audio not an interview',
  TOO_FAST: 'Completed too fast',
  DUPLICATE_RESPONDENT: 'Duplicate respondent',
  NOT_ASSIGNED_CONTACT: 'Not an assigned contact',
  ANSWERS_IMPLAUSIBLE: 'Answers implausible',
  OTHER: 'Other',
};

export function ProjectDisputesTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const { disputes } = useMockStore();
  const { showToast } = useWuShowToast();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const openDisputes = useMemo(
    () => disputes.filter((d) => d.projectId === project.id && d.status === 'OPEN'),
    [disputes, project.id],
  );

  const handleResolve = (disputeId: string, outcome: 'REVERSED' | 'UPHELD') => {
    setBusyId(disputeId);
    void delay(300).then(() => {
      resolveDispute(disputeId, outcome, replies[disputeId] ?? '');
      setBusyId(null);
      showToast({
        message:
          outcome === 'REVERSED'
            ? 'Rejection reversed. Response approved.'
            : 'Rejection upheld.',
        variant: 'success',
      });
    });
  };

  return (
    <div>
      <div className={styles.header}>
        <h2 className={styles.title}>Disputes</h2>
        <p className={styles.subtitle}>
          Field agents contesting a rejection. Reverse it to approve the response, or uphold it and
          say why.
        </p>
      </div>

      {openDisputes.length === 0 ? (
        <EmptyState title="No open disputes." description="" />
      ) : (
        <div className={styles.list}>
          {openDisputes.map((dispute) => (
            <Card key={dispute.id} className={styles.card}>
              <p className={styles.meta}>
                <strong>{dispute.respondentName}</strong> · Response {dispute.responseId} · Agent:{' '}
                {dispute.agentName}
              </p>
              <p className={styles.meta}>
                Original rejection:{' '}
                {REASON_LABEL[dispute.rejectionReason] ?? dispute.rejectionReason}
                {dispute.rejectionNote ? ` — ${dispute.rejectionNote}` : ''}
              </p>
              <div className={styles.note}>{dispute.agentNote}</div>
              <div className={styles.reply}>
                <WuTextarea
                  placeholder="Your answer to the agent"
                  rows={3}
                  value={replies[dispute.id] ?? ''}
                  onChange={(e) =>
                    setReplies((prev) => ({ ...prev, [dispute.id]: e.target.value }))
                  }
                />
              </div>
              <div className={styles.actions}>
                <WuButton
                  variant="primary"
                  disabled={busyId === dispute.id}
                  onClick={() => handleResolve(dispute.id, 'REVERSED')}
                >
                  Reverse and approve
                </WuButton>
                <WuButton
                  variant="outline"
                  color="error"
                  disabled={busyId === dispute.id}
                  onClick={() => handleResolve(dispute.id, 'UPHELD')}
                >
                  Uphold rejection
                </WuButton>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}