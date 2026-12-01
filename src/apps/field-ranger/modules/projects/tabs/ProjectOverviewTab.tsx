'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { MetricCard, type MetricAccent, type MetricValueTone } from '@field-ranger/components/shared/MetricCard';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { Agent, AgentPerformanceRow, Contact, ContactStatus } from '@field-ranger/types/models';

import styles from './ProjectOverviewTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);
const WuTable = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTable })),
  { ssr: false },
);

const RESPONDENT_PAGE_SIZE = 8;

type StatusFilterOption = { value: string; label: string };

const STATUS_FILTER_OPTIONS: StatusFilterOption[] = [
  { value: 'ALL', label: 'All' },
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'COMPLETED', label: 'Completed' },
];

const CONTACT_STATUS_LABEL: Record<ContactStatus, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

function agentInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function buildAgentPerformance(
  projectId: string,
  agentIds: string[],
  agents: Agent[],
  contacts: Contact[],
): AgentPerformanceRow[] {
  const projectContacts = contacts.filter((c) => c.projectId === projectId);
  return agentIds
    .map((agentId) => {
      const agent = agents.find((a) => a.id === agentId);
      if (!agent) return null;
      const assigned = projectContacts.filter((c) => c.assignedAgentId === agentId).length;
      const completed = projectContacts.filter(
        (c) => c.assignedAgentId === agentId && c.status === 'COMPLETED',
      ).length;
      const percentage = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;
      return {
        agentId,
        name: agent.name,
        email: agent.email,
        assigned,
        completed,
        percentage,
        lastActiveAt: agent.lastActiveAt,
      };
    })
    .filter((row): row is AgentPerformanceRow => row !== null);
}

function completionTone(rate: number | null): { accent: MetricAccent; valueTone: MetricValueTone } {
  if (rate === null) return { accent: 'gray', valueTone: 'default' };
  if (rate < 40) return { accent: 'red', valueTone: 'red' };
  if (rate < 75) return { accent: 'amber', valueTone: 'default' };
  return { accent: 'green', valueTone: 'green' };
}

export function ProjectOverviewTab() {
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const { project } = useOutletContext<ProjectOutletContext>();
  const { agents, contacts, quotas, currentUser } = useMockStore();

  const [respondentSearch, setRespondentSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterOption>(STATUS_FILTER_OPTIONS[0]);
  const [respondentPage, setRespondentPage] = useState(0);

  const isManager = currentUser.role === 'MANAGER';
  const isAssigned = project.collectionMode === 'ASSIGNED';
  const isOpen = project.collectionMode === 'OPEN';

  const projectContacts = useMemo(
    () => contacts.filter((c) => c.projectId === project.id),
    [contacts, project.id],
  );

  const activeAgents = useMemo(
    () =>
      project.agentIds.filter((id) => agents.find((a) => a.id === id)?.status === 'ACTIVE').length,
    [agents, project.agentIds],
  );

  const pendingNotStarted = projectContacts.filter((c) => c.status === 'NOT_STARTED').length;
  const completedContacts = projectContacts.filter((c) => c.status === 'COMPLETED').length;
  const completionRate =
    isAssigned && projectContacts.length > 0
      ? Math.round((completedContacts / projectContacts.length) * 100)
      : null;

  const completionColors = completionTone(completionRate);

  const agentPerformance = useMemo(
    () => buildAgentPerformance(project.id, project.agentIds, agents, contacts),
    [project.id, project.agentIds, agents, contacts],
  );

  const showQuotas =
    isAssigned && project.questionproSurveyId !== null && quotas.quotas.length > 0;

  const filteredRespondents = useMemo(() => {
    const term = respondentSearch.trim().toLowerCase();
    return projectContacts.filter((contact) => {
      if (statusFilter.value !== 'ALL' && contact.status !== statusFilter.value) return false;
      if (!term) return true;
      const agentName =
        agents.find((a) => a.id === contact.assignedAgentId)?.name ?? 'Unassigned';
      return [contact.name, contact.phone, contact.email ?? '', agentName]
        .join(' ')
        .toLowerCase()
        .includes(term);
    });
  }, [agents, projectContacts, respondentSearch, statusFilter.value]);

  const respondentPageCount = Math.max(
    1,
    Math.ceil(filteredRespondents.length / RESPONDENT_PAGE_SIZE),
  );
  const safePage = Math.min(respondentPage, respondentPageCount - 1);
  const pagedRespondents = filteredRespondents.slice(
    safePage * RESPONDENT_PAGE_SIZE,
    safePage * RESPONDENT_PAGE_SIZE + RESPONDENT_PAGE_SIZE,
  );

  const agentColumns = [
    {
      id: 'agent',
      header: 'Agent',
      cell: ({ row }) => {
        const agent = agents.find((a) => a.id === row.original.agentId);
        const color = agent?.color ?? '#6366f1';
        return (
          <div className={styles.agentCell}>
            <span className={styles.agentAvatar} style={{ backgroundColor: color }}>
              {agentInitials(row.original.name)}
            </span>
            <span>{row.original.name}</span>
          </div>
        );
      },
    },
    { accessorKey: 'assigned', header: 'Assigned' },
    { accessorKey: 'completed', header: 'Completed' },
    {
      id: 'progress',
      header: 'Progress',
      cell: ({ row }) => (
        <div className={styles.progressCell}>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{ width: `${row.original.percentage}%` }}
            />
          </div>
          <span className={styles.progressPct}>{row.original.percentage}%</span>
        </div>
      ),
    },
    {
      id: 'lastActive',
      header: 'Last Active',
      cell: ({ row }) =>
        row.original.lastActiveAt ? formatRelativeTime(row.original.lastActiveAt) : '—',
    },
  ] as IWuTableColumnDef<AgentPerformanceRow>[];

  const respondentColumns = [
    { accessorKey: 'name', header: 'Name' },
    {
      id: 'wave',
      header: 'Wave',
      cell: ({ row }) => row.original.waveName ?? '—',
    },
    {
      id: 'agent',
      header: 'Assigned Agent',
      cell: ({ row }) =>
        agents.find((a) => a.id === row.original.assignedAgentId)?.name ?? 'Unassigned',
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.original.status;
        const tone =
          status === 'COMPLETED'
            ? styles.contactStatusDone
            : status === 'IN_PROGRESS'
              ? styles.contactStatusProgress
              : '';
        return (
          <span className={`${styles.contactStatus} ${tone}`}>
            {CONTACT_STATUS_LABEL[status]}
          </span>
        );
      },
    },
    {
      id: 'lastActivity',
      header: 'Last Activity',
      cell: ({ row }) =>
        row.original.lastActivityAt ? formatRelativeTime(row.original.lastActivityAt) : '—',
    },
  ] as IWuTableColumnDef<Contact>[];

  if (isOpen) {
    return (
      <div className={styles.openLayout}>
        <div className={styles.openMetrics}>
          <MetricCard
            label="Collected"
            value={String(project.completedSubmissionCount)}
            subLabel="Submitted interviews"
            accent="green"
          />
          <MetricCard
            label="Agents"
            value={String(project.agentCount)}
            accent="purple"
          />
        </div>
        {isManager ? (
          <div className={styles.actionsCard}>
            <h2 className={styles.actionsTitle}>Actions</h2>
            <button
              type="button"
              className={styles.actionLink}
              onClick={() => navigate(`/projects/${project.id}/agents`)}
            >
              Add Agents
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <div className={styles.metricRow}>
        <MetricCard label="Total Contacts" value={String(projectContacts.length)} accent="indigo" />
        <MetricCard
          label="Responses Collected"
          value={String(project.completedSubmissionCount)}
          accent="green"
        />
        <MetricCard
          label="Completion Rate"
          value={completionRate !== null ? `${completionRate}%` : '—'}
          accent={completionColors.accent}
          valueTone={completionColors.valueTone}
        />
        <MetricCard label="Active Agents" value={String(activeAgents)} accent="purple" />
        <MetricCard
          label="Pending Contacts"
          value={String(pendingNotStarted)}
          subLabel={`${pendingNotStarted} not started`}
          accent="amber"
        />
      </div>

      {showQuotas ? (
        <section className={styles.quotaSection}>
          <h2 className={styles.sectionTitle}>Quota progress</h2>
          <div className={styles.quotaGrid}>
            {quotas.quotas.map((quota) => {
              const remaining = Math.max(quota.target - quota.completed, 0);
              return (
                <article key={quota.id} className={styles.quotaCard}>
                  <h3 className={styles.quotaName}>{quota.name}</h3>
                  <p className={styles.quotaType}>{quota.quotaType}</p>
                  <div className={styles.quotaBarTrack}>
                    <div
                      className={styles.quotaBarFill}
                      style={{ width: `${Math.min(quota.percentage, 100)}%` }}
                    />
                  </div>
                  <p className={styles.quotaLegend}>
                    {quota.completed} collected · {remaining} remaining
                  </p>
                  {quota.options.map((option) => (
                    <div key={option.label} className={styles.quotaOption}>
                      <span>{option.label}</span>
                      <span>
                        {option.completed}/{option.target}
                      </span>
                    </div>
                  ))}
                  <p className={styles.comingSoon}>
                    Coming soon: QC-passed and QC-pending breakdown per quota
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {isManager ? (
        <div className={styles.actionsCard}>
          <h2 className={styles.actionsTitle}>Actions</h2>
          <div className={styles.actionsList}>
            <button
              type="button"
              className={styles.actionLink}
              onClick={() => navigate(`/projects/${project.id}/agents`)}
            >
              Add Agents
            </button>
            <button
              type="button"
              className={styles.actionLink}
              onClick={() => navigate(`/projects/${project.id}/contacts`)}
            >
              Add Contacts
            </button>
            <button
              type="button"
              className={styles.actionLink}
              onClick={() => {
                navigate(`/projects/${project.id}/contacts`);
                showToast({ message: 'Select contacts to reassign', variant: 'info' });
              }}
            >
              Reassign Contacts
            </button>
          </div>
        </div>
      ) : null}

      <section className={styles.tableSection}>
        <h2 className={styles.sectionTitle}>Agent Performance</h2>
        <div className={styles.tableWrap}>
          <WuTable
            data={agentPerformance as unknown[]}
            columns={agentColumns as unknown as IWuTableColumnDef<unknown>[]}
            variant="bordered"
            sort={{ enabled: true }}
            NoDataContent={
              <EmptyState title="No agent assignments yet." description="Add agents to this project." />
            }
          />
        </div>
      </section>

      {isAssigned ? (
        <section className={styles.tableSection}>
          <div className={styles.tableSectionHeader}>
            <h2 className={styles.sectionTitle}>Respondent Status</h2>
            <div className={styles.filters}>
              <WuInput
                className={styles.searchInput}
                variant="outlined"
                placeholder="Search by respondent name..."
                value={respondentSearch}
                onChange={(e) => {
                  setRespondentSearch(e.target.value);
                  setRespondentPage(0);
                }}
              />
              <div className={styles.statusSelect}>
                <WuSelect
                  data={STATUS_FILTER_OPTIONS}
                  accessorKey={{ value: 'value', label: 'label' }}
                  value={statusFilter}
                  onSelect={(option) => {
                    if (
                      option &&
                      typeof option === 'object' &&
                      !Array.isArray(option) &&
                      'value' in option
                    ) {
                      setStatusFilter(option as StatusFilterOption);
                      setRespondentPage(0);
                    }
                  }}
                  placeholder="Filter by status"
                />
              </div>
            </div>
          </div>
          <div className={styles.tableWrap}>
            <WuTable
              data={pagedRespondents as unknown[]}
              columns={respondentColumns as unknown as IWuTableColumnDef<unknown>[]}
              variant="bordered"
              NoDataContent={
                <EmptyState
                  title="No contacts yet"
                  description="Add contacts to start collecting responses."
                />
              }
            />
          </div>
          {filteredRespondents.length > RESPONDENT_PAGE_SIZE ? (
            <div className={styles.pager}>
              <WuButton
                variant="outlined"
                size="sm"
                disabled={safePage === 0}
                onClick={() => setRespondentPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </WuButton>
              <WuButton
                variant="outlined"
                size="sm"
                disabled={safePage >= respondentPageCount - 1}
                onClick={() => setRespondentPage((p) => Math.min(respondentPageCount - 1, p + 1))}
              >
                Next
              </WuButton>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
