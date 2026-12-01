'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { useWickUILib } from '@/components/ui/useWickUILib';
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

type StatusFilter = 'ALL' | AgentStatus;
type ProjectFilterOption = { value: string; label: string };

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'Total agents' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'INVITED', label: 'Invited' },
  { id: 'DEACTIVATED', label: 'Deactivated' },
];

type AddModalPhase = 'form' | 'syncing' | 'sync_failed' | 'sync_done';

function roleChipClass(role: AgentOrgRole): string {
  if (role === 'QC_REVIEWER') return `${styles.roleChip} ${styles.roleChipQc}`;
  return `${styles.roleChip} ${styles.roleChipField}`;
}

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
          accessorKey: 'name',
          header: 'Agent',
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
                <span className={styles.avatar} style={{ backgroundColor: agent.color }}>
                  {agentInitials(agent.name)}
                </span>
                <div className={styles.agentText}>
                  <div className={styles.agentName}>{agent.name}</div>
                  <div className={styles.agentEmail}>{agent.email}</div>
                </div>
              </div>
            );
          },
        },
        {
          id: 'status',
          accessorKey: 'status',
          header: 'Status',
          size: 130,
          minSize: 110,
          cell: ({ row }) => {
            const agent = row.original;
            const inviteFailed = agent.inviteStatus === 'FAILED';
            const inviteNotSent = agent.inviteStatus === 'NOT_SENT';
            return (
              <div className={styles.statusCell}>
                <AgentStatusBadge status={agent.status} />
                {inviteNotSent ? (
                  <span className={`${styles.inviteHint} ${styles.inviteHintMuted}`}>
                    Invite not sent
                  </span>
                ) : null}
                {inviteFailed ? (
                  <span className={`${styles.inviteHint} ${styles.inviteHintError}`}>
                    Invite failed
                  </span>
                ) : null}
              </div>
            );
          },
        },
        {
          id: 'roles',
          accessorKey: 'roles',
          header: 'Role',
          size: 160,
          minSize: 130,
          cell: ({ row }) => (
            <div className={styles.roleChips}>
              {row.original.roles.map((role) => (
                <span key={role} className={roleChipClass(role)}>
                  {AGENT_ROLE_LABEL[role]}
                </span>
              ))}
            </div>
          ),
        },
        {
          id: 'projects',
          accessorKey: 'projectIds',
          header: 'Projects',
          size: 190,
          minSize: 140,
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
          size: 120,
          minSize: 100,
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
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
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
      ] as IWuTableColumnDef<Agent>[],
    [openProfile, projectNameMap, showToast],
  );

  if (loading || !wick) {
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

  const {
    WuButton,
    WuInput,
    WuSelect,
    WuTable,
    WuModal,
    WuModalHeader,
    WuModalContent,
    WuModalFooter,
    WuModalClose,
  } = wick;

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Agents</h1>
          <p className={styles.pageSubtitle}>
            Organisation directory. Filter by status, then open an agent for details.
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
          size="compact"
          tableLayout="fixed"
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