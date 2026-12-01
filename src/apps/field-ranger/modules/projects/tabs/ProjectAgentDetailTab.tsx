'use client';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';

import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { Card } from '@field-ranger/components/shared/Card';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { agentInitials } from '@field-ranger/lib/agentDisplay';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';

import styles from './ProjectAgentDetailTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);

export function ProjectAgentDetailTab() {
  const { agentId } = useParams<{ agentId: string }>();
  const navigate = useNavigate();
  const { project } = useOutletContext<ProjectOutletContext>();
  const { agents, contacts } = useMockStore();

  const agent = useMemo(
    () => agents.find((a) => a.id === agentId),
    [agents, agentId],
  );

  const projectContacts = useMemo(
    () => contacts.filter((c) => c.projectId === project.id && c.assignedAgentId === agentId),
    [contacts, project.id, agentId],
  );

  const stats = useMemo(() => {
    const assigned = projectContacts.length;
    const completed = projectContacts.filter((c) => c.status === 'COMPLETED').length;
    return { assigned, completed };
  }, [projectContacts]);

  if (!agent || !project.agentIds.includes(agent.id)) {
    return <EmptyState title="Agent not on this project." />;
  }

  return (
    <div>
      <button
        type="button"
        className={styles.backLink}
        onClick={() => navigate(`/projects/${project.id}/agents`)}
      >
        Back to project agents
      </button>

      <div className={styles.headerRow}>
        <div className={styles.profileMain}>
          <span className={styles.avatar} style={{ backgroundColor: agent.color }}>
            {agentInitials(agent.name)}
          </span>
          <div>
            <h1 className={styles.name}>{agent.name}</h1>
            <AgentStatusBadge status={agent.status} />
          </div>
        </div>
        <WuButton variant="outline" onClick={() => navigate(`/agents/${agent.id}`)}>
          Edit Agent
        </WuButton>
      </div>

      <div className={styles.grid}>
        <Card>
          <h2 className={styles.sectionTitle}>Contact Information</h2>
          <dl>
            <div className={styles.dlRow}>
              <dt>Email</dt>
              <dd>{agent.email}</dd>
            </div>
            <div className={styles.dlRow}>
              <dt>Phone</dt>
              <dd>{agent.phone ?? '—'}</dd>
            </div>
            <div className={styles.dlRow}>
              <dt>Status</dt>
              <dd>
                <AgentStatusBadge status={agent.status} />
              </dd>
            </div>
            <div className={styles.dlRow}>
              <dt>Last Active</dt>
              <dd>
                {agent.lastActiveAt ? formatRelativeTime(agent.lastActiveAt) : '—'}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className={styles.sectionTitle}>Summary Stats</h2>
          <dl>
            <div className={styles.dlRow}>
              <dt>Total interviews</dt>
              <dd>{stats.completed}</dd>
            </div>
            <div className={styles.dlRow}>
              <dt>Assigned contacts</dt>
              <dd>{stats.assigned}</dd>
            </div>
            <div className={styles.dlRow}>
              <dt>Violations</dt>
              <dd>0</dd>
            </div>
          </dl>
          <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--fr-gray-500)' }}>
            No violations recorded. This agent has a clean quality record.
          </p>
        </Card>
      </div>
    </div>
  );
}