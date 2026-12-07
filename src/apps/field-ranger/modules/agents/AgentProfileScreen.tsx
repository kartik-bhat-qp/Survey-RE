'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { StatusBadge } from '@field-ranger/components/shared/StatusBadge';
import { deactivateAgent, delay, resendInvitation } from '@field-ranger/data/mock-store';
import { useFrPageClass } from '@field-ranger/hooks/useFrBodyClass';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { agentInitials } from '@field-ranger/lib/agentDisplay';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { Project } from '@field-ranger/types/models';

import styles from './AgentProfileScreen.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuTable = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTable })),
  { ssr: false },
);

type AgentProjectRow = {
  project: Project;
};

export function AgentProfileScreen() {
  useFrPageClass('fr-agent-profile-page');
  const { agentId } = useParams<{ agentId: string }>();
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const { agents, projects, agentActivities } = useMockStore();

  const [loading, setLoading] = useState(true);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const agent = useMemo(
    () => agents.find((a) => a.id === agentId),
    [agents, agentId],
  );

  useEffect(() => {
    let active = true;
    void delay(400).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const projectRows = useMemo((): AgentProjectRow[] => {
    if (!agent) return [];
    return agent.projectIds
      .map((id) => projects.find((p) => p.id === id))
      .filter((p): p is Project => Boolean(p))
      .map((project) => ({ project }));
  }, [agent, projects]);

  const activity = agentId ? (agentActivities[agentId] ?? []) : [];

  const projectColumns = useMemo(
    () =>
      [
        {
          id: 'project',
          header: 'Project',
          cell: ({ row }) => (
            <button
              type="button"
              className={styles.projectLink}
              onClick={() => navigate(`/projects/${row.original.project.id}/overview`)}
            >
              {row.original.project.name}
            </button>
          ),
        },
        {
          id: 'status',
          header: 'Project status',
          cell: ({ row }) => <StatusBadge status={row.original.project.status} />,
        },
        {
          id: 'responses',
          header: 'Responses collected',
          cell: ({ row }) => row.original.project.completedSubmissionCount,
        },
      ] as IWuTableColumnDef<AgentProjectRow>[],
    [navigate],
  );

  if (loading) {
    return (
      <PageContainer>
        <div className={styles.page}>
          <SkeletonBar height={16} width="100px" />
          <div style={{ marginTop: 12 }}>
            <SkeletonBar height={120} />
          </div>
          <div style={{ marginTop: 12 }}>
            <SkeletonBar height={88} />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (!agent) {
    return (
      <PageContainer>
        <EmptyState
          title="Agent not found"
          description="Return to the agents directory."
          action={
            <WuButton variant="outlined" onClick={() => navigate('/agents')}>
              Back to Field Team
            </WuButton>
          }
        />
      </PageContainer>
    );
  }

  const canResend =
    agent.status !== 'DEACTIVATED' &&
    (agent.status === 'INVITED' ||
      agent.inviteStatus === 'FAILED' ||
      agent.inviteStatus === 'NOT_SENT');

  const joinedLabel = agent.joinedAt
    ? new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(agent.joinedAt))
    : agent.status === 'INVITED'
      ? 'Invite pending'
      : '—';

  return (
    <PageContainer>
      <div className={styles.page}>
        <button type="button" className={styles.backLink} onClick={() => navigate('/agents')}>
          ← Field Team
        </button>

        <div className={styles.stack}>
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.profileMain}>
                <span className={styles.avatar} style={{ backgroundColor: agent.color }}>
                  {agentInitials(agent.name)}
                </span>
                <div className={styles.identity}>
                  <h1 className={styles.name}>{agent.name}</h1>
                  <AgentStatusBadge status={agent.status} />
                </div>
              </div>
              {agent.status !== 'DEACTIVATED' ? (
                <div className={styles.iconActions}>
                  <button
                    type="button"
                    className={styles.iconBtn}
                    aria-label="Resend invitation email"
                    title="Resend invitation email"
                    onClick={() => {
                      resendInvitation(agent.id);
                      showToast({
                        message: canResend
                          ? 'Invitation resent'
                          : 'Invitation email resent',
                        variant: 'success',
                      });
                    }}
                  >
                    <span className="wm-mail" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                    aria-label="Deactivate agent"
                    title="Deactivate agent"
                    onClick={() => setDeactivateOpen(true)}
                  >
                    <span className="wm-block" aria-hidden />
                  </button>
                </div>
              ) : null}
            </div>

            <div className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Email</span>
                <span className={styles.metaValue}>{agent.email}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Phone</span>
                <span className={styles.metaValue}>{agent.phone ?? '—'}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Date joined</span>
                <span className={styles.metaValue}>{joinedLabel}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Organisation</span>
                <span className={styles.metaValue}>{agent.organization}</span>
              </div>
            </div>
          </section>

          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Device</h2>
            <p className={styles.sectionHint}>
              Populated after the agent installs the app and signs in.
            </p>
            <div className={styles.metaGrid}>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Device model</span>
                <span className={styles.metaValue}>{agent.device?.model ?? '—'}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>OS</span>
                <span className={styles.metaValue}>{agent.device?.platform ?? '—'}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>OS version</span>
                <span className={styles.metaValue}>{agent.device?.osVersion ?? '—'}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Synced responses</span>
                <span className={styles.metaValue}>
                  {agent.device?.syncedResponses ?? 0}
                </span>
              </div>
            </div>
          </section>

          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Projects</h2>
            <p className={styles.sectionHint}>Projects this agent is collecting on.</p>
            <div className={styles.tableWrap}>
              <WuTable
                data={projectRows as unknown[]}
                columns={projectColumns as unknown as IWuTableColumnDef<unknown>[]}
                variant="unstyled"
                size="default"
                tableLayout="fixed"
                sort={{ enabled: true }}
                NoDataContent={<EmptyState title="Not on any project yet." />}
              />
            </div>
          </section>

          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Activity</h2>
            {activity.length === 0 ? (
              <p className={styles.activityEmpty}>
                Nothing recorded yet. Activity is kept from the moment it happens; anything before
                that was never logged.
              </p>
            ) : (
              <ul className={styles.timeline}>
                {activity.map((item) => (
                  <li key={item.id} className={styles.timelineItem}>
                    <span>{item.label}</span>
                    <span className={styles.timelineTime}>
                      {formatRelativeTime(item.occurredAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <ConfirmModal
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate agent"
        description={`${agent.name} will lose access to Field.`}
        confirmLabel="Deactivate"
        destructive
        onConfirm={() => {
          deactivateAgent(agent.id);
          showToast({ message: 'Agent deactivated', variant: 'success' });
          navigate('/agents');
        }}
      />
    </PageContainer>
  );
}
