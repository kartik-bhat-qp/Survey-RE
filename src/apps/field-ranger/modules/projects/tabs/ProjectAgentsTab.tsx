'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AddToFieldTeamModal } from '@field-ranger/components/shared/AddToFieldTeamModal';
import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import {
  addAgentsToProject,
  delay,
  removeAgentFromProject,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { AGENT_AVATAR_COLOR, agentInitials } from '@field-ranger/lib/agentDisplay';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { Agent } from '@field-ranger/types/models';

import styles from './ProjectAgentsTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuTable = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTable })),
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
const WuCheckbox = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCheckbox })),
  { ssr: false },
);

type ProjectAgentRow = {
  agent: Agent;
  completed: number;
  qcFailed: number;
};

export function ProjectAgentsTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const { agents, reviewItems } = useMockStore();

  const [addOpen, setAddOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [removeTarget, setRemoveTarget] = useState<Agent | null>(null);
  const [saving, setSaving] = useState(false);

  const rows = useMemo((): ProjectAgentRow[] => {
    return project.agentIds
      .map((id) => agents.find((a) => a.id === id))
      .filter((a): a is Agent => Boolean(a))
      .map((agent) => {
        const reviews = reviewItems.filter(
          (r) => r.projectId === project.id && r.agentId === agent.id,
        );
        return {
          agent,
          completed: reviews.filter((r) => r.reviewStatus === 'APPROVED').length,
          qcFailed: reviews.filter((r) => r.reviewStatus === 'REJECTED').length,
        };
      });
  }, [project.agentIds, project.id, agents, reviewItems]);

  const filteredPickList = useMemo(() => {
    const term = search.trim().toLowerCase();
    const pool = agents.filter(
      (a) => a.status !== 'DEACTIVATED' && a.roles.includes('FIELD_AGENT'),
    );
    if (!term) return pool;
    return pool.filter((a) =>
      [a.name, a.email, a.phone ?? ''].join(' ').toLowerCase().includes(term),
    );
  }, [agents, search]);

  const openAgent = useCallback(
    (agentId: string) => {
      navigate(`/projects/${project.id}/agents/${agentId}`);
    },
    [navigate, project.id],
  );

  const columns = useMemo(
    () =>
      [
        {
          id: 'agent',
          accessorKey: 'agent',
          header: 'Agent',
          enableSorting: true,
          sortingFn: (rowA, rowB) =>
            rowA.original.agent.name.localeCompare(rowB.original.agent.name),
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 200,
          minSize: 160,
          cell: ({ row }) => {
            const { agent } = row.original;
            return (
              <div
                className={styles.agentCell}
                onClick={() => openAgent(agent.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') openAgent(agent.id);
                }}
                role="link"
                tabIndex={0}
              >
                <span
                  className={styles.avatar}
                  style={{ backgroundColor: AGENT_AVATAR_COLOR }}
                >
                  {agentInitials(agent.name)}
                </span>
                <span className={styles.agentName}>{agent.name}</span>
              </div>
            );
          },
        },
        {
          id: 'email',
          accessorFn: (row: ProjectAgentRow) => row.agent.email,
          header: 'Email',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 220,
          minSize: 160,
          cell: ({ row }) => (
            <span className={styles.emailCell} title={row.original.agent.email}>
              {row.original.agent.email}
            </span>
          ),
        },
        {
          id: 'status',
          accessorFn: (row: ProjectAgentRow) => row.agent.status,
          header: 'Status',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 120,
          minSize: 100,
          maxSize: 140,
          cell: ({ row }) => <AgentStatusBadge status={row.original.agent.status} />,
        },
        {
          accessorKey: 'completed',
          header: 'Completed',
          enableSorting: true,
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
          size: 110,
          minSize: 100,
          maxSize: 120,
          cell: ({ row }) => (
            <span className={styles.metricValue}>{row.original.completed}</span>
          ),
        },
        {
          accessorKey: 'qcFailed',
          header: 'QC failed',
          enableSorting: true,
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
          size: 110,
          minSize: 100,
          maxSize: 120,
          cell: ({ row }) => (
            <span className={styles.metricValue}>{row.original.qcFailed}</span>
          ),
        },
        {
          id: 'lastSync',
          accessorFn: (row: ProjectAgentRow) => row.agent.lastActiveAt ?? '',
          header: 'Last sync',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 130,
          minSize: 110,
          maxSize: 150,
          cell: ({ row }) => (
            <span className={styles.lastSync}>
              {row.original.agent.lastActiveAt
                ? formatRelativeTime(row.original.agent.lastActiveAt)
                : '—'}
            </span>
          ),
        },
        {
          id: 'rowActions',
          accessorFn: (row: ProjectAgentRow) => row.agent.id,
          header: () => <span>Actions</span>,
          enableSorting: false,
          cellAlign: 'center' as const,
          headerAlign: 'center' as const,
          size: 110,
          minSize: 100,
          maxSize: 130,
          cell: ({ row }) => (
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.removeBtn}
                disabled={project.agentIds.length <= 1}
                onClick={(e) => {
                  e.stopPropagation();
                  setRemoveTarget(row.original.agent);
                }}
              >
                Remove
              </button>
            </div>
          ),
        },
      ] as IWuTableColumnDef<ProjectAgentRow>[],
    [openAgent, project.agentIds.length],
  );

  const confirmAdd = useCallback(() => {
    const toAdd = pickedIds.filter((id) => !project.agentIds.includes(id));
    if (toAdd.length === 0) {
      setAddOpen(false);
      return;
    }
    setSaving(true);
    void delay(400).then(() => {
      addAgentsToProject(project.id, toAdd);
      setSaving(false);
      setAddOpen(false);
      setPickedIds([]);
      setSearch('');
      showToast({
        message: `${toAdd.length} team member${toAdd.length === 1 ? '' : 's'} added to project.`,
        variant: 'success',
      });
    });
  }, [pickedIds, project.agentIds, project.id, showToast]);

  const confirmRemove = () => {
    if (!removeTarget) return;
    if (project.agentIds.length <= 1) {
      showToast({ message: 'Keep at least one agent on the project.', variant: 'error' });
      return;
    }
    removeAgentFromProject(project.id, removeTarget.id);
    setRemoveTarget(null);
    showToast({ message: 'Agent removed from project.', variant: 'success' });
  };

  const closeAddModal = (open: boolean) => {
    setAddOpen(open);
    if (!open) {
      setPickedIds([]);
      setSearch('');
    }
  };

  return (
    <div>
      <div className={styles.header}>
        <div className={styles.headerCopy}>
          <h2 className={styles.title}>Field Team</h2>
          <p className={styles.subtitle}>
            Field agents assigned to this project. Open someone for collection detail, or add more
            from your organisation directory.
          </p>
        </div>
        <WuButton
          variant="primary"
          onClick={() => {
            setPickedIds([]);
            setSearch('');
            setAddOpen(true);
          }}
        >
          Add
        </WuButton>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No one on this project yet."
          description="Add field agents to start collecting responses."
          action={
            <WuButton variant="primary" onClick={() => setAddOpen(true)}>
              Add
            </WuButton>
          }
        />
      ) : (
        <div className={styles.tableWrap}>
          <WuTable
            data={rows as unknown[]}
            columns={columns as unknown as IWuTableColumnDef<unknown>[]}
            variant="unstyled"
            size="default"
            tableLayout="fixed"
            sort={{ enabled: true }}
            isLoading={false}
          />
        </div>
      )}

      {addOpen ? (
        <WuModal
          open={addOpen}
          onOpenChange={closeAddModal}
          color="primary"
          size="lg"
          maxWidth={720}
        >
          <WuModalHeader>Add to project</WuModalHeader>
          <WuModalContent>
            <div className={styles.modalSearch}>
              <WuInput
                variant="outlined"
                placeholder="Search name, email, phone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                Icon={<span className="wm-search" aria-hidden />}
                iconPosition="left"
              />
            </div>
            <div className={styles.modalToolbar}>
              <WuButton variant="outlined" size="sm" onClick={() => setInviteOpen(true)}>
                Add
              </WuButton>
            </div>
            <div className={styles.modalList}>
              {filteredPickList.length === 0 ? (
                <p className={styles.modalEmpty}>
                  {search.trim()
                    ? 'No one matches your search.'
                    : 'No field agents available to add. Use Add to invite someone new.'}
                </p>
              ) : (
                filteredPickList.map((agent) => {
                  const onProject = project.agentIds.includes(agent.id);
                  const checked = pickedIds.includes(agent.id) || onProject;
                  return (
                    <label
                      key={agent.id}
                      className={`${styles.checkRow} ${
                        onProject ? styles.checkRowDisabled : ''
                      }`}
                    >
                      <WuCheckbox
                        checked={checked}
                        disabled={onProject}
                        onChange={(next) => {
                          if (onProject) return;
                          setPickedIds((prev) =>
                            next ? [...prev, agent.id] : prev.filter((id) => id !== agent.id),
                          );
                        }}
                      />
                      <span
                        className={styles.avatar}
                        style={{ backgroundColor: AGENT_AVATAR_COLOR }}
                      >
                        {agentInitials(agent.name)}
                      </span>
                      <span className={styles.checkCopy}>
                        <span className={styles.checkName}>{agent.name}</span>
                        <span className={styles.checkEmail}>{agent.email}</span>
                      </span>
                      {onProject ? <span className={styles.onProject}>On project</span> : null}
                    </label>
                  );
                })
              )}
            </div>
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outlined">Cancel</WuModalClose>
            <WuButton
              variant="primary"
              disabled={
                saving ||
                pickedIds.filter((id) => !project.agentIds.includes(id)).length === 0
              }
              onClick={confirmAdd}
            >
              {saving ? 'Adding...' : 'Add to project'}
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      <AddToFieldTeamModal
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        defaultRole="FIELD_AGENT"
        onInvited={(agent) => {
          if (agent.roles.includes('FIELD_AGENT')) {
            setPickedIds((prev) => (prev.includes(agent.id) ? prev : [...prev, agent.id]));
          }
        }}
      />

      <ConfirmModal
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title="Remove from project"
        description={
          removeTarget
            ? `Remove ${removeTarget.name} from this project?`
            : 'Remove this agent from the project?'
        }
        confirmLabel="Remove"
        destructive
        onConfirm={confirmRemove}
      />
    </div>
  );
}
