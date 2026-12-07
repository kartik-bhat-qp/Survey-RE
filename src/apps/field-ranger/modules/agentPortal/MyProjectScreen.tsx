'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { MetricCard } from '@field-ranger/components/shared/MetricCard';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import {
  agentCheckIn,
  agentCheckOut,
  agentStartCollecting,
  delay,
  fileAgentDispute,
  markAgentSurveyReady,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type {
  Agent,
  FieldAgentResponse,
  Location,
  ProjectAgentFielding,
  RejectionReason,
} from '@field-ranger/types/models';

import styles from './MyProjectScreen.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuTable = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTable })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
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

const REJECTION_LABEL: Record<RejectionReason, string> = {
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

const STATUS_LABEL: Record<FieldAgentResponse['status'], string> = {
  UNVERIFIED: 'Flagged / waiting',
  APPROVED: 'Approved',
  REJECTED: 'Not approved',
};

function resolveAgent(agents: Agent[], email: string): Agent | null {
  return agents.find((a) => a.email === email) ?? null;
}

export function MyProjectScreen() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const { projects, fieldAgentResponses, agents, currentUser, fielding, locations } =
    useMockStore();

  const [loading, setLoading] = useState(true);
  const [disputeTarget, setDisputeTarget] = useState<FieldAgentResponse | null>(null);
  const [disputeNote, setDisputeNote] = useState('');

  const project = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projects, projectId],
  );

  const agent = useMemo(
    () => resolveAgent(agents, currentUser.email),
    [agents, currentUser.email],
  );

  const myFielding: ProjectAgentFielding | null = useMemo(() => {
    if (!project || !agent) return null;
    return (
      fielding.find((f) => f.projectId === project.id && f.agentId === agent.id) ?? {
        projectId: project.id,
        agentId: agent.id,
        activeLocationId: null,
        status: 'NOT_CHECKED_IN',
        connectivity: 'OFFLINE',
        geofence: 'UNKNOWN',
        surveyReady: false,
        lastSeenAt: null,
        lastSyncAt: null,
        checkedInAt: null,
        checkedOutAt: null,
        responsesToday: 0,
        responsesInGeofence: 0,
        responsesOutGeofence: 0,
      }
    );
  }, [agent, fielding, project]);

  const assignedLocations = useMemo((): Location[] => {
    if (!project || !agent) return [];
    const ids = project.agentLocationMap?.[agent.id] ?? [];
    const source = ids.length > 0 ? ids : project.locationIds;
    return source
      .map((id) => locations.find((l) => l.id === id))
      .filter((l): l is Location => Boolean(l));
  }, [agent, locations, project]);

  const responses = useMemo(
    () => fieldAgentResponses.filter((r) => r.projectId === projectId),
    [fieldAgentResponses, projectId],
  );

  const metrics = useMemo(() => {
    const collected = responses.length;
    const approved = responses.filter((r) => r.status === 'APPROVED').length;
    const rejected = responses.filter((r) => r.status === 'REJECTED').length;
    const waiting = responses.filter((r) => r.status === 'UNVERIFIED').length;
    const openDisputes = responses.filter((r) => r.disputeStatus === 'DISPUTED').length;
    return { collected, approved, rejected, waiting, openDisputes };
  }, [responses]);

  useEffect(() => {
    let active = true;
    void delay(400).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const disputeNoteLength = disputeNote.trim().length;
  const disputeValid = disputeNoteLength >= 5 && disputeNoteLength <= 2000;

  const columns = useMemo(
    () =>
      [
        { accessorKey: 'id', header: 'Response' },
        { accessorKey: 'respondentName', header: 'Respondent' },
        {
          id: 'collected',
          header: 'Collected',
          cell: ({ row }) => formatRelativeTime(row.original.collectedAt),
        },
        {
          id: 'status',
          header: 'Status',
          cell: ({ row }) => STATUS_LABEL[row.original.status],
        },
        {
          id: 'why',
          header: 'Why',
          cell: ({ row }) =>
            row.original.rejectionReason
              ? REJECTION_LABEL[row.original.rejectionReason]
              : '—',
        },
        {
          id: 'dispute',
          header: 'Dispute',
          cell: ({ row }) => {
            const response = row.original;
            if (response.disputeStatus === 'DISPUTED') {
              return <span className={`${styles.disputeChip} ${styles.disputeDisputed}`}>Disputed</span>;
            }
            if (response.disputeStatus === 'ACCEPTED') {
              return (
                <span className={`${styles.disputeChip} ${styles.disputeAccepted}`}>
                  Dispute accepted
                </span>
              );
            }
            if (response.disputeStatus === 'DECLINED') {
              return (
                <span className={`${styles.disputeChip} ${styles.disputeDeclined}`}>
                  Dispute declined
                </span>
              );
            }
            if (response.status === 'REJECTED') {
              return (
                <button
                  type="button"
                  className={styles.disputeBtn}
                  onClick={() => {
                    setDisputeTarget(response);
                    setDisputeNote('');
                  }}
                >
                  Dispute
                </button>
              );
            }
            return '—';
          },
        },
      ] as IWuTableColumnDef<FieldAgentResponse>[],
    [],
  );

  if (loading) {
    return (
      <PageContainer>
        <SkeletonBar height={20} width="120px" />
        <SkeletonBar height={48} />
        <SkeletonBar height={280} />
      </PageContainer>
    );
  }

  if (!project) {
    return (
      <PageContainer>
        <EmptyState title="Project not found" />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <button type="button" className={styles.backLink} onClick={() => navigate('/my')}>
        ‹ My projects
      </button>
      <h1 className={styles.title}>{project.name}</h1>

      {agent && myFielding && project.status === 'ACTIVE' ? (
        <section className={styles.checkInCard}>
          <div className={styles.checkInHead}>
            <h2 className={styles.checkInTitle}>Field day</h2>
            <span className={styles.checkInStatus}>
              {myFielding.status === 'NOT_CHECKED_IN'
                ? 'Not checked in'
                : myFielding.status === 'CHECKED_IN'
                  ? 'Checked in'
                  : myFielding.status === 'COLLECTING'
                    ? 'Collecting'
                    : 'Checked out'}
            </span>
          </div>
          <ul className={styles.readyList}>
            <li className={myFielding.surveyReady ? styles.readyDone : undefined}>
              Survey downloaded on device
            </li>
            <li className={myFielding.status !== 'NOT_CHECKED_IN' ? styles.readyDone : undefined}>
              Checked in at site
            </li>
            <li className={myFielding.status === 'COLLECTING' ? styles.readyDone : undefined}>
              Collecting responses
            </li>
          </ul>
          <div className={styles.checkInActions}>
            {myFielding.status === 'NOT_CHECKED_IN' ? (
              <>
                <WuButton
                  variant="outlined"
                  onClick={() => {
                    markAgentSurveyReady(project.id, agent.id, true);
                    showToast({ message: 'Survey marked ready on device', variant: 'success' });
                  }}
                >
                  Mark survey ready
                </WuButton>
                <WuButton
                  variant="primary"
                  disabled={assignedLocations.length === 0}
                  onClick={() => {
                    const locId =
                      assignedLocations[0]?.id ?? project.locationIds[0] ?? null;
                    agentCheckIn(project.id, agent.id, locId);
                    markAgentSurveyReady(project.id, agent.id, true);
                    showToast({
                      message: locId
                        ? `Checked in at ${assignedLocations[0]?.name ?? 'site'}`
                        : 'Checked in',
                      variant: 'success',
                    });
                  }}
                >
                  Check in
                </WuButton>
              </>
            ) : null}
            {myFielding.status === 'CHECKED_IN' ? (
              <WuButton
                variant="primary"
                onClick={() => {
                  agentStartCollecting(project.id, agent.id);
                  showToast({ message: 'Collection started', variant: 'success' });
                }}
              >
                Start collecting
              </WuButton>
            ) : null}
            {myFielding.status === 'COLLECTING' || myFielding.status === 'CHECKED_IN' ? (
              <WuButton
                variant="outlined"
                onClick={() => {
                  agentCheckOut(project.id, agent.id);
                  showToast({ message: 'Checked out for the day', variant: 'success' });
                }}
              >
                Check out
              </WuButton>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className={styles.metricRow}>
        <MetricCard label="Collected" value={String(metrics.collected)} accent="blue" />
        <MetricCard label="Approved" value={String(metrics.approved)} accent="green" valueTone="green" />
        <MetricCard label="Not approved" value={String(metrics.rejected)} accent="red" valueTone="red" />
        <MetricCard
          label="Flagged / waiting"
          value={String(metrics.waiting)}
          accent="gray"
        />
        <MetricCard
          label="Open disputes"
          value={String(metrics.openDisputes)}
          accent="amber"
        />
      </div>

      <div className={styles.tableWrap}>
        <WuTable
          data={responses as unknown[]}
          columns={columns as unknown as IWuTableColumnDef<unknown>[]}
          variant="unstyled"
          size="default"
          tableLayout="fixed"
          sort={{ enabled: true }}
          NoDataContent={
            <EmptyState title="No responses yet. They appear here once the app syncs them." />
          }
        />
      </div>

      {disputeTarget ? (
        <WuModal
          open
          onOpenChange={(open) => {
            if (!open) setDisputeTarget(null);
          }}
          variant="action"
          size="sm"
        >
          <WuModalHeader>Dispute this rejection</WuModalHeader>
          <WuModalContent>
            <WuTextarea
              placeholder="e.g. The respondent was at work and asked me to come back later."
              value={disputeNote}
              onChange={(e) => setDisputeNote(e.target.value)}
            />
            <p className={styles.charCount}>
              {disputeNoteLength}/2000 characters (minimum 5)
            </p>
            <p className={styles.disputeHelper}>
              A reviewer reads this and either reverses the rejection or tells you why it stands.
              Each response can be disputed once.
            </p>
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton
              variant="primary"
              disabled={!disputeValid || !agent}
              onClick={() => {
                if (!agent || !disputeTarget) return;
                const ok = fileAgentDispute(disputeTarget.id, disputeNote, agent);
                if (ok) {
                  showToast({
                    message: 'Dispute sent. A reviewer will look at it.',
                    variant: 'success',
                  });
                  setDisputeTarget(null);
                } else {
                  showToast({ message: 'Could not send dispute.', variant: 'error' });
                }
              }}
            >
              Send
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}
    </PageContainer>
  );
}