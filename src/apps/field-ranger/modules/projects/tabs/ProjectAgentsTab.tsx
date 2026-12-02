'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import {
  addAgent,
  addAgentsToProject,
  delay,
  removeAgentFromProject,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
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

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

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
    const pool = agents.filter((a) => a.status !== 'DEACTIVATED');
    if (!term) return pool;
    return pool.filter((a) =>
      [a.name, a.email, a.phone ?? ''].join(' ').toLowerCase().includes(term),
    );
  }, [agents, search]);

  const columns = useMemo(
    () =>
      [
      {
        accessorKey: 'agent',
        header: 'Agent',
        cell: ({ row }) => {
          const { agent } = row.original;
          return (
            <div
              className={styles.agentCell}
              onClick={() => navigate(`/projects/${project.id}/agents/${agent.id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') navigate(`/projects/${project.id}/agents/${agent.id}`);
              }}
              role="link"
              tabIndex={0}
            >
              <span className={styles.avatar} style={{ background: agent.color }}>
                {initials(agent.name)}
              </span>
              <div>
                <div>{agent.name}</div>
                <div style={{ fontSize: 12, color: 'var(--fr-gray-500)' }}>{agent.email}</div>
              </div>
            </div>
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <AgentStatusBadge status={row.original.agent.status} />,
      },
      {
        accessorKey: 'completed',
        header: 'Completed',
      },
      {
        accessorKey: 'qcFailed',
        header: 'QC failed',
      },
      {
        id: 'lastSync',
        header: 'Last sync',
        cell: ({ row }) =>
          row.original.agent.lastActiveAt
            ? formatRelativeTime(row.original.agent.lastActiveAt)
            : '—',
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <WuButton
            variant="link"
            onClick={() => setRemoveTarget(row.original.agent)}
            disabled={project.agentIds.length <= 1}
          >
            Remove from project
          </WuButton>
        ),
      },
      ] as IWuTableColumnDef<ProjectAgentRow>[],
    [navigate, project.agentIds.length, project.id],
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
      showToast({ message: `${toAdd.length} agent(s) added to project.`, variant: 'success' });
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

  const addNewAgent = () => {
    const agent = addAgent({
      name: 'New Field Agent',
      email: `agent.${Date.now()}@example.in`,
      phone: '+91 98000 00000',
      roles: ['FIELD_AGENT'],
    });
    setPickedIds((prev) => [...prev, agent.id]);
    showToast({ message: 'Agent created. Select them to add to this project.', variant: 'info' });
  };

  return (
    <div>
      <div className={styles.toolbar}>
        <span style={{ fontSize: 14, color: 'var(--fr-gray-600)' }}>
          {rows.length} agent{rows.length === 1 ? '' : 's'} on this project
        </span>
        <WuButton variant="primary" onClick={() => setAddOpen(true)}>
          Add Agents
        </WuButton>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No agents on this project yet."
          description="Add field agents to start collecting responses."
          action={
            <WuButton variant="primary" onClick={() => setAddOpen(true)}>
              Add Agents
            </WuButton>
          }
        />
      ) : (
        <WuTable
          data={rows as unknown[]}
          columns={columns as unknown as IWuTableColumnDef<unknown>[]}
          variant="unstyled"
          size="default"
          tableLayout="fixed"
          sort={{ enabled: true }}
          isLoading={false}
        />
      )}

      {addOpen ? (
        <WuModal open={addOpen} onOpenChange={setAddOpen} variant="action" size="md">
          <WuModalHeader>Add Agents</WuModalHeader>
          <WuModalContent>
            <WuInput
              variant="outlined"
              placeholder="Search agents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div style={{ marginTop: 12 }}>
              <WuButton variant="outline" size="sm" onClick={addNewAgent}>
                Add new agent
              </WuButton>
            </div>
            <div className={styles.modalList} style={{ marginTop: 16 }}>
              {filteredPickList.length === 0 ? (
                <p style={{ fontSize: 14, color: 'var(--fr-gray-500)' }}>
                  {search.trim()
                    ? 'No agents match your search.'
                    : 'No agents available to add. Use “Add new agent” to create one.'}
                </p>
              ) : (
                filteredPickList.map((agent) => {
                  const onProject = project.agentIds.includes(agent.id);
                  const checked = pickedIds.includes(agent.id) || onProject;
                  return (
                    <label key={agent.id} className={styles.checkRow}>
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
                      <span>{agent.name}</span>
                      {onProject ? <span className={styles.onProject}>On project</span> : null}
                    </label>
                  );
                })
              )}
            </div>
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton variant="primary" disabled={saving} onClick={confirmAdd}>
              {saving ? 'Adding...' : 'Add to project'}
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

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