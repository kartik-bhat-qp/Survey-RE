'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AddToFieldTeamModal } from '@field-ranger/components/shared/AddToFieldTeamModal';
import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { useWickUILib } from '@/components/ui/useWickUILib';
import { deactivateAgent, delay, resendInvitation } from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import {
  AGENT_AVATAR_COLOR,
  AGENT_ROLE_LABEL,
  agentInitials,
  primaryAgentRole,
} from '@field-ranger/lib/agentDisplay';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { Agent } from '@field-ranger/types/models';

import styles from './AgentsDirectoryScreen.module.css';

type ProjectFilterOption = { value: string; label: string };

function formatProjectNames(names: string[]): { label: string; title: string } {
  if (names.length === 0) return { label: '—', title: '' };
  if (names.length === 1) return { label: names[0], title: names[0] };
  if (names.length === 2) return { label: names.join(', '), title: names.join(', ') };
  return {
    label: `${names[0]} +${names.length - 1}`,
    title: names.join(', '),
  };
}

export function AgentsDirectoryScreen() {
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const wick = useWickUILib();
  const { agents, projects } = useMockStore();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<ProjectFilterOption>({
    value: 'ALL',
    label: 'All projects',
  });
  const [deactivateTarget, setDeactivateTarget] = useState<Agent | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void delay(400).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const projectOptions = useMemo<ProjectFilterOption[]>(
    () => [
      { value: 'ALL', label: 'All projects' },
      ...projects.map((p) => ({ value: p.id, label: p.name })),
    ],
    [projects],
  );

  const filteredAgents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return agents.filter((agent) => {
      if (projectFilter.value !== 'ALL' && !agent.projectIds.includes(projectFilter.value)) {
        return false;
      }
      if (!term) return true;
      const haystack = [agent.name, agent.email, agent.phone ?? ''].join(' ').toLowerCase();
      return haystack.includes(term);
    });
  }, [agents, projectFilter.value, search]);

  const projectNameMap = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [projects]);

  const openProfile = useCallback(
    (agent: Agent) => {
      navigate(`/agents/${agent.id}`);
    },
    [navigate],
  );

  const columns = useMemo(() => {
    if (!wick) return [] as IWuTableColumnDef<Agent>[];
    const { WuChip } = wick;

    return [
      {
        id: 'agent',
        accessorKey: 'name',
        header: 'Name',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 240,
        minSize: 180,
        cell: ({ row }) => {
          const agent = row.original;
          return (
            <div
              role="button"
              tabIndex={0}
              className={styles.agentCell}
              onClick={() => openProfile(agent)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openProfile(agent);
              }}
            >
              <span className={styles.avatar} style={{ backgroundColor: AGENT_AVATAR_COLOR }}>
                {agentInitials(agent.name)}
              </span>
              <span className={styles.agentName}>{agent.name}</span>
            </div>
          );
        },
      },
      {
        accessorKey: 'email',
        header: 'Email',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 240,
        minSize: 180,
        cell: ({ row }) => (
          <span className={styles.agentEmail}>{row.original.email}</span>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: 'Status',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 120,
        minSize: 100,
        maxSize: 140,
        cell: ({ row }) => <AgentStatusBadge status={row.original.status} />,
      },
      {
        id: 'role',
        accessorKey: 'roles',
        header: 'Role',
        enableSorting: false,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 130,
        minSize: 110,
        maxSize: 150,
        cell: ({ row }) => {
          const role = primaryAgentRole(row.original.roles);
          return (
            <WuChip size="md" variant="secondary">
              {AGENT_ROLE_LABEL[role]}
            </WuChip>
          );
        },
      },
      {
        id: 'projects',
        accessorKey: 'projectIds',
        header: 'Projects',
        enableSorting: false,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 220,
        minSize: 160,
        cell: ({ row }) => {
          const names = row.original.projectIds
            .map((id) => projectNameMap.get(id))
            .filter((name): name is string => Boolean(name));
          const { label, title } = formatProjectNames(names);
          return (
            <span className={styles.projectsCell} title={title || undefined}>
              {label}
            </span>
          );
        },
      },
      {
        id: 'lastSync',
        accessorKey: 'lastActiveAt',
        header: 'Last sync',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 130,
        minSize: 110,
        maxSize: 150,
        cell: ({ row }) => {
          const at =
            row.original.device?.lastSignInAt ?? row.original.lastActiveAt ?? null;
          return (
            <span className={styles.lastSync}>{at ? formatRelativeTime(at) : '—'}</span>
          );
        },
      },
      {
        id: 'actions',
        accessorKey: 'id',
        header: 'Actions',
        size: 150,
        minSize: 140,
        maxSize: 160,
        enableSorting: false,
        sticky: 'right' as const,
        cellAlign: 'center' as const,
        headerAlign: 'center' as const,
        cell: ({ row }) => {
          const agent = row.original;
          if (agent.status === 'DEACTIVATED') {
            return <span className={styles.actionsEmpty}>—</span>;
          }
          const canResend =
            agent.status === 'INVITED' || agent.inviteStatus === 'FAILED';
          return (
            <div className={styles.rowActions}>
              {canResend ? (
                <button
                  type="button"
                  className={styles.rowActionBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    resendInvitation(agent.id);
                    showToast({ message: 'Invitation resent', variant: 'success' });
                  }}
                >
                  Resend
                </button>
              ) : null}
              <button
                type="button"
                className={`${styles.rowActionBtn} ${styles.rowActionDanger}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setDeactivateTarget(agent);
                }}
              >
                Deactivate
              </button>
            </div>
          );
        },
      },
    ] as IWuTableColumnDef<Agent>[];
  }, [openProfile, projectNameMap, showToast, wick]);

  if (loading || !wick) {
    return (
      <PageContainer>
        <div className={styles.skeletonHeader}>
          <SkeletonBar height={28} width="120px" />
          <SkeletonSubtitle />
        </div>
        <SkeletonBar height={320} />
      </PageContainer>
    );
  }

  const { WuButton, WuInput, WuSelect, WuTable } = wick;

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderText}>
          <h1 className={styles.pageTitle}>Field Team</h1>
          <p className={styles.pageSubtitle}>
            Manage field agents and QC reviewers. Open someone for details.
          </p>
        </div>
        <WuButton
          variant="primary"
          Icon={<span className="wm-add" aria-hidden />}
          onClick={() => setAddOpen(true)}
        >
          Add
        </WuButton>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <WuInput
            variant="outlined"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            Icon={<span className="wm-search" aria-hidden />}
            iconPosition="left"
          />
          {search ? (
            <button
              type="button"
              className={styles.searchClear}
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <span className="wm-close" aria-hidden />
            </button>
          ) : null}
        </div>
        <div className={styles.projectSelect}>
          <WuSelect
            data={projectOptions}
            accessorKey={{ value: 'value', label: 'label' }}
            value={projectFilter}
            onSelect={(option) => {
              if (
                option &&
                typeof option === 'object' &&
                !Array.isArray(option) &&
                'value' in option
              ) {
                setProjectFilter(option as ProjectFilterOption);
              }
            }}
            placeholder="All projects"
          />
        </div>
      </div>

      <div className={styles.tableWrap}>
        <WuTable
          data={filteredAgents as unknown[]}
          columns={columns as unknown as IWuTableColumnDef<unknown>[]}
          variant="unstyled"
          size="default"
          tableLayout="fixed"
          sort={{ enabled: true }}
          NoDataContent={<EmptyState title="No team members match these filters." />}
        />
      </div>

      <ConfirmModal
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
        title="Deactivate agent"
        description={
          deactivateTarget
            ? `${deactivateTarget.name} will lose access to Field.`
            : ''
        }
        confirmLabel="Deactivate"
        destructive
        onConfirm={() => {
          if (!deactivateTarget) return;
          deactivateAgent(deactivateTarget.id);
          showToast({ message: 'Agent deactivated', variant: 'success' });
          setDeactivateTarget(null);
        }}
      />

      <AddToFieldTeamModal open={addOpen} onOpenChange={setAddOpen} />
    </PageContainer>
  );
}

function SkeletonSubtitle() {
  return (
    <div style={{ marginTop: 8 }}>
      <SkeletonBar height={16} width="480px" />
    </div>
  );
}
