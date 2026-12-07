'use client';

import { useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';

import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { ProjectAgentFielding } from '@field-ranger/types/models';

import styles from './ProjectOverviewTab.module.css';

function isPresent(status: ProjectAgentFielding['status']): boolean {
  return status === 'CHECKED_IN' || status === 'COLLECTING' || status === 'CHECKED_OUT';
}

export function ProjectOverviewTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const { agents, fielding } = useMockStore();

  const projectAgents = useMemo(
    () => agents.filter((a) => project.agentIds.includes(a.id)),
    [agents, project.agentIds],
  );

  const checkedIn = useMemo(() => {
    return projectAgents.filter((agent) => {
      const row = fielding.find((f) => f.projectId === project.id && f.agentId === agent.id);
      return row ? isPresent(row.status) : false;
    }).length;
  }, [fielding, project.id, projectAgents]);

  const agentTotal = project.agentCount;
  const checkedInLabel =
    project.status === 'DRAFT' ? '—' : `${checkedIn} / ${agentTotal}`;

  const cards = [
    { label: 'Responses collected', value: String(project.completedSubmissionCount) },
    { label: 'Field Team', value: String(agentTotal) },
    { label: 'Checked in', value: checkedInLabel },
  ];

  return (
    <div className={styles.summaryRow}>
      {cards.map((card) => (
        <div key={card.label} className={styles.summaryCard}>
          <div className={styles.summaryValue}>{card.value}</div>
          <div className={styles.summaryLabel}>{card.label}</div>
        </div>
      ))}
    </div>
  );
}
