'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import {
  addAgent,
  deactivateAgent,
  delay,
  resendInvitation,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { AGENT_ROLE_LABEL, agentInitials } from '@field-ranger/lib/agentDisplay';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { Agent, AgentOrgRole, AgentStatus } from '@field-ranger/types/models';

import styles from './AgentsDirectoryScreen.module.css';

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

type StatusFilter = 'ALL' | AgentStatus;
type ProjectFilterOption = { value: string; label: string };

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'Total agents' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'INVITED', label: 'Invited' },
  { id: 'DEACTIVATED', label: 'Deactivated' },
];

type AddModalPhase = 'form' | 'syncing' | 'sync_failed' | 'sync_done';

export function AgentsDirectoryScreen() {
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const { agents, projects } = useMockStore();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [projectFilter, setProjectFilter] = useState<ProjectFilterOption>({
    value: 'ALL',
    label: 'All projects',
  });
  const [deactivateTarget, setDeactivateTarget] = useState<Agent | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addPhase, setAddPhase] = useState<AddModalPhase>('form');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRoles, setNewRoles] = useState<AgentOrgRole[]>(['FIELD_AGENT']);
  const [addBusy, setAddBusy] = useState(false);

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

  const counts = useMemo(
    () => ({
      ALL: agents.length,
      ACTIVE: agents.filter((a) => a.status === 'ACTIVE').length,
      INVITED: agents.filter((a) => a.status === 'INVITED').length,
      DEACTIVATED: agents.filter((a) => a.status === 'DEACTIVATED').length,
    }),
    [agents],
  );

  const filteredAgents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return agents.filter((agent) => {
      if (statusFilter !== 'ALL' && agent.status !== statusFilter) return false;
      if (projectFilter.value !== 'ALL' && !agent.projectIds.includes(projectFilter.value)) {
        return false;
      }
      if (!term) return true;
      const haystack = [agent.name, agent.email, agent.phone ?? ''].join(' ').toLowerCase();
      return haystack.includes(term);
    });
  }, [agents, projectFilter.value, search, statusFilter]);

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

  const toggleRole = (role: AgentOrgRole) => {
    setNewRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  };

  const resetAddModal = () => {
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewRoles(['FIELD_AGENT']);
    setAddPhase('form');
    setAddBusy(false);
  };

  const submitNewAgent = async () => {
    if (!newName.trim() || !newEmail.trim()) return;
    setAddBusy(true);
    setAddPhase('syncing');
    await delay(600);
    const qpSyncFailed = newEmail.toLowerCase().includes('fail');
    addAgent(
      {
        name: newName,
        email: newEmail,
        phone: newPhone,
        roles: newRoles.length > 0 ? newRoles : ['FIELD_AGENT'],
      },
      qpSyncFailed,
    );
    setAddPhase(qpSyncFailed ? 'sync_failed' : 'sync_done');
    setAddBusy(false);
  };

  const columns = useMemo(
    () =>
      [
        {
          id: 'agent',
          header: 'Agent',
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
                <span className={styles.avatar} style={{ backgroundColor: agent.color }}>
                  {agentInitials(agent.name)}
                </span>
                <div>
                  <div className={styles.agentName}>{agent.name}</div>
                  <div className={styles.agentEmail}>{agent.email}</div>
                </div>
              </div>
            );
          },
        },
        {
          id: 'status',
          header: 'Status',
          cell: ({ row }) => {
            const agent = row.original;
            return (
              <div className={styles.statusCell}>
                <AgentStatusBadge status={agent.status} />
                {agent.inviteStatus === 'NOT_SENT' ? (
                  <span className={styles.inviteHint}>Invite not sent</span>
                ) : null}
                {agent.inviteStatus === 'FAILED' ? (
                  <span className={styles.inviteHint}>Invite failed</span>
                ) : null}
              </div>
            );
          },
        },
        {
          id: 'roles',
          header: 'Role',
          cell: ({ row }) => (
            <div className={styles.roleChips}>
              {row.original.roles.map((role) => (
                <span key={role} className={styles.roleChip}>
                  {AGENT_ROLE_LABEL[role]}
                </span>
              ))}
            </div>
          ),
        },
        {
          id: 'projects',
          header: 'Projects',
          cell: ({ row }) => {
            const names = row.original.projectIds
              .map((id) => projectNameMap.get(id))
              .filter(Boolean);
            return (
              <span className={styles.projectsCell}>
                {names.length > 0 ? names.join(', ') : '—'}
              </span>
            );
          },
        },
        {
          id: 'lastSync',
          header: 'Last sync',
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
          header: '',
          cell: ({ row }) => {
            const agent = row.original;
            if (agent.status === 'DEACTIVATED') return null;
            return (
              <div className={styles.rowActions}>
                {(agent.status === 'INVITED' || agent.inviteStatus === 'FAILED') && (
                  <button
                    type="button"
                    className={styles.rowActionBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      resendInvitation(agent.id);
                      showToast({ message: 'Invitation resent', variant: 'success' });
                    }}
                  >
                    Resend invitation
                  </button>
                )}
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
      ] as IWuTableColumnDef<Agent>[],
    [openProfile, projectNameMap, showToast],
  );

  if (loading) {
    return (
      <PageContainer>
        <div className={styles.skeletonHeader}>
          <SkeletonBar height={28} width="120px" />
          <SkeletonSubtitle />
        </div>
        <SkeletonBar height={88} />
        <SkeletonBar height={320} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Agents</h1>
          <p className={styles.pageSubtitle}>
            Organisation directory. Click a card to filter. Click a row to open the agent.
          </p>
        </div>
        <WuButton
          variant="primary"
          onClick={() => {
            resetAddModal();
            setAddOpen(true);
          }}
        >
          Add agent
        </WuButton>
      </div>

      <div className={styles.summaryRow}>
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`${styles.summaryCard} ${
              statusFilter === option.id ? styles.summaryCardActive : ''
            }`}
            onClick={() => setStatusFilter(option.id)}
          >
            <div className={styles.summaryValue}>{counts[option.id]}</div>
            <div className={styles.summaryLabel}>{option.label}</div>
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <WuInput
          className={styles.searchInput}
          variant="outlined"
          placeholder="Search name, email, phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          Icon={<span className="wm-search" aria-hidden />}
          iconPosition="left"
        />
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
          variant="bordered"
          sort={{ enabled: true }}
          NoDataContent={
            <EmptyState title="No agents match these filters." />
          }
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
        }}
      />

      {addOpen ? (
        <WuModal
          open={addOpen}
          onOpenChange={(open) => {
            if (!open) {
              setAddOpen(false);
              resetAddModal();
            }
          }}
          variant="action"
          size="sm"
        >
          <WuModalHeader>Add New Agent</WuModalHeader>
          <WuModalContent>
            {addPhase === 'form' ? (
              <>
                <p style={{ fontSize: 14, color: 'var(--fr-gray-600)', marginBottom: 16 }}>
                  Add a field agent or a QC reviewer. We will create their QuestionPro subaccount,
                  then email them how to sign in.
                </p>
                <div className={styles.modalField}>
                  <WuInput
                    variant="outlined"
                    placeholder="Agent name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </div>
                <div className={styles.modalField}>
                  <WuInput
                    variant="outlined"
                    placeholder="agent@example.com"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                  />
                </div>
                <div className={styles.modalField}>
                  <WuInput
                    variant="outlined"
                    placeholder="555-0100"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                  />
                </div>
                <div>
                  <span style={{ fontSize: 14, color: 'var(--fr-gray-700)' }}>Role</span>
                  <div className={styles.modalRoles}>
                    {(['FIELD_AGENT', 'QC_REVIEWER'] as AgentOrgRole[]).map((role) => (
                      <button
                        key={role}
                        type="button"
                        className={`${styles.roleToggle} ${
                          newRoles.includes(role) ? styles.roleToggleOn : ''
                        }`}
                        onClick={() => toggleRole(role)}
                      >
                        {AGENT_ROLE_LABEL[role]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
            {addPhase === 'syncing' ? (
              <p className={styles.syncPending}>QP sync pending</p>
            ) : null}
            {addPhase === 'sync_failed' ? (
              <p className={styles.syncFailed}>QP sync failed</p>
            ) : null}
            {addPhase === 'sync_done' ? (
              <p className={styles.syncPending}>Subaccount created. Invitation email sent.</p>
            ) : null}
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            {addPhase === 'form' ? (
              <>
                <WuModalClose variant="outline">Cancel</WuModalClose>
                <WuButton
                  variant="primary"
                  disabled={addBusy || !newName.trim() || !newEmail.trim()}
                  onClick={() => void submitNewAgent()}
                >
                  {addBusy ? 'Please wait...' : 'Add agent'}
                </WuButton>
              </>
            ) : (
              <WuButton
                variant="primary"
                onClick={() => {
                  setAddOpen(false);
                  resetAddModal();
                }}
              >
                Done
              </WuButton>
            )}
          </WuModalFooter>
        </WuModal>
      ) : null}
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