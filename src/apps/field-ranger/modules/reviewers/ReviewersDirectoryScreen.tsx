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
import { REVIEWER_AVATAR_COLOR, agentInitials } from '@field-ranger/lib/agentDisplay';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { Agent, Project } from '@field-ranger/types/models';

import styles from './ReviewersDirectoryScreen.module.css';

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

type StatusFilter = 'ALL' | 'ACTIVE' | 'INVITED' | 'UNASSIGNED';
type ProjectFilterOption = { value: string; label: string };
type AddModalPhase = 'form' | 'syncing' | 'sync_failed' | 'sync_done';

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'Total reviewers' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'INVITED', label: 'Invited' },
  { id: 'UNASSIGNED', label: 'Unassigned' },
];

function assignedProjectsForReviewer(reviewerId: string, projects: Project[]): Project[] {
  return projects.filter((project) => project.qcReviewerIds.includes(reviewerId));
}

export function ReviewersDirectoryScreen() {
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const { agents, projects, reviewItems, disputes } = useMockStore();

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

  const reviewers = useMemo(
    () => agents.filter((agent) => agent.roles.includes('QC_REVIEWER')),
    [agents],
  );

  const projectOptions = useMemo<ProjectFilterOption[]>(
    () => [
      { value: 'ALL', label: 'All projects' },
      ...projects.map((p) => ({ value: p.id, label: p.name })),
    ],
    [projects],
  );

  const assignmentMap = useMemo(() => {
    const map = new Map<string, Project[]>();
    reviewers.forEach((reviewer) => {
      map.set(reviewer.id, assignedProjectsForReviewer(reviewer.id, projects));
    });
    return map;
  }, [projects, reviewers]);

  const pendingByReviewer = useMemo(() => {
    const map = new Map<string, number>();
    reviewers.forEach((reviewer) => {
      const assignedIds = new Set(
        (assignmentMap.get(reviewer.id) ?? []).map((project) => project.id),
      );
      const pending = reviewItems.filter(
        (item) => assignedIds.has(item.projectId) && item.reviewStatus === 'UNVERIFIED',
      ).length;
      map.set(reviewer.id, pending);
    });
    return map;
  }, [assignmentMap, reviewItems, reviewers]);

  const openDisputesByReviewer = useMemo(() => {
    const map = new Map<string, number>();
    reviewers.forEach((reviewer) => {
      const assignedIds = new Set(
        (assignmentMap.get(reviewer.id) ?? []).map((project) => project.id),
      );
      const open = disputes.filter(
        (dispute) => assignedIds.has(dispute.projectId) && dispute.status === 'OPEN',
      ).length;
      map.set(reviewer.id, open);
    });
    return map;
  }, [assignmentMap, disputes, reviewers]);

  const counts = useMemo(
    () => ({
      ALL: reviewers.length,
      ACTIVE: reviewers.filter((a) => a.status === 'ACTIVE').length,
      INVITED: reviewers.filter((a) => a.status === 'INVITED').length,
      UNASSIGNED: reviewers.filter(
        (a) => a.status !== 'DEACTIVATED' && (assignmentMap.get(a.id) ?? []).length === 0,
      ).length,
    }),
    [assignmentMap, reviewers],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reviewers.filter((agent) => {
      if (statusFilter === 'UNASSIGNED') {
        if (agent.status === 'DEACTIVATED') return false;
        if ((assignmentMap.get(agent.id) ?? []).length > 0) return false;
      } else if (statusFilter !== 'ALL' && agent.status !== statusFilter) {
        return false;
      }

      if (
        projectFilter.value !== 'ALL' &&
        !(assignmentMap.get(agent.id) ?? []).some((p) => p.id === projectFilter.value)
      ) {
        return false;
      }

      if (!term) return true;
      const haystack = [agent.name, agent.email, agent.phone ?? '', agent.organization]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [assignmentMap, projectFilter.value, reviewers, search, statusFilter]);

  const openProfile = useCallback(
    (agent: Agent) => {
      navigate(`/agents/${agent.id}`);
    },
    [navigate],
  );

  const resetAddModal = () => {
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setAddPhase('form');
    setAddBusy(false);
  };

  const submitNewReviewer = async () => {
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
        roles: ['QC_REVIEWER'],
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
          id: 'reviewer',
          header: 'Reviewer',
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
                <span className={styles.avatar} style={{ backgroundColor: REVIEWER_AVATAR_COLOR }}>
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
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 140,
          minSize: 120,
          maxSize: 160,
          cell: ({ row }) => {
            const agent = row.original;
            return (
              <div className={styles.statusCell}>
                <AgentStatusBadge status={agent.status} />
                {agent.inviteStatus === 'NOT_SENT' ? (
                  <span className={styles.inviteHint}>Invite not sent</span>
                ) : null}
                {agent.inviteStatus === 'FAILED' ? (
                  <span className={`${styles.inviteHint} ${styles.inviteHintError}`}>
                    Invite failed
                  </span>
                ) : null}
              </div>
            );
          },
        },
        {
          id: 'projects',
          header: 'Assigned projects',
          enableSorting: false,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 240,
          minSize: 180,
          cell: ({ row }) => {
            const names = (assignmentMap.get(row.original.id) ?? []).map((p) => p.name);
            return (
              <span className={styles.projectsCell}>
                {names.length > 0 ? names.join(', ') : '—'}
              </span>
            );
          },
        },
        {
          id: 'pending',
          header: 'Pending review',
          enableSorting: true,
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
          size: 120,
          minSize: 100,
          maxSize: 130,
          cell: ({ row }) => {
            const count = pendingByReviewer.get(row.original.id) ?? 0;
            return (
              <span className={count > 0 ? styles.metricHot : styles.meta}>
                {count > 0 ? count : '—'}
              </span>
            );
          },
        },
        {
          id: 'disputes',
          header: 'Open disputes',
          enableSorting: true,
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
          size: 120,
          minSize: 100,
          maxSize: 130,
          cell: ({ row }) => {
            const count = openDisputesByReviewer.get(row.original.id) ?? 0;
            return (
              <span className={count > 0 ? styles.metricHot : styles.meta}>
                {count > 0 ? count : '—'}
              </span>
            );
          },
        },
        {
          id: 'lastActive',
          header: 'Last active',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 130,
          minSize: 110,
          maxSize: 150,
          cell: ({ row }) => (
            <span className={styles.lastActive}>
              {row.original.lastActiveAt
                ? formatRelativeTime(row.original.lastActiveAt)
                : '—'}
            </span>
          ),
        },
        {
          id: 'actions',
          header: 'Actions',
          size: 72,
          minSize: 64,
          maxSize: 80,
          enableSorting: false,
          cellAlign: 'center' as const,
          headerAlign: 'center' as const,
          cell: ({ row }) => {
            const agent = row.original;
            if (agent.status === 'DEACTIVATED') return null;
            return (
              <div className={styles.rowActions}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  aria-label="Resend invitation email"
                  title="Resend invitation email"
                  onClick={(e) => {
                    e.stopPropagation();
                    resendInvitation(agent.id);
                    showToast({ message: 'Invitation resent', variant: 'success' });
                  }}
                >
                  <span className="wm-mail" aria-hidden />
                </button>
                <button
                  type="button"
                  className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
                  aria-label="Deactivate reviewer"
                  title="Deactivate reviewer"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeactivateTarget(agent);
                  }}
                >
                  <span className="wm-block" aria-hidden />
                </button>
              </div>
            );
          },
        },
      ] as IWuTableColumnDef<Agent>[],
    [
      assignmentMap,
      openDisputesByReviewer,
      openProfile,
      pendingByReviewer,
      showToast,
    ],
  );

  const emptyState = useMemo(() => {
    if (search.trim() || statusFilter !== 'ALL' || projectFilter.value !== 'ALL') {
      return (
        <EmptyState
          title="No reviewers match these filters"
          description="Try a different search or clear the filters."
        />
      );
    }
    return (
      <EmptyState
        title="No reviewers yet"
        description="Add a QC reviewer so they can verify flagged responses across your projects."
        action={
          <WuButton
            variant="primary"
            onClick={() => {
              resetAddModal();
              setAddOpen(true);
            }}
          >
            Add reviewer
          </WuButton>
        }
      />
    );
  }, [projectFilter.value, search, statusFilter]);

  if (loading) {
    return (
      <PageContainer>
        <div className={styles.skeletonHeader}>
          <SkeletonBar height={28} width="160px" />
          <div style={{ marginTop: 8 }}>
            <SkeletonBar height={16} width="420px" />
          </div>
        </div>
        <SkeletonBar height={88} />
        <div style={{ marginTop: 16 }}>
          <SkeletonBar height={36} width={288} />
        </div>
        <div style={{ marginTop: 16 }}>
          <SkeletonBar height={320} />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Reviewers</h1>
          <p className={styles.pageSubtitle}>
            QC reviewers who verify flagged responses and settle disputes across your projects.
          </p>
        </div>
        <WuButton
          variant="primary"
          Icon={<span aria-hidden>+</span>}
          onClick={() => {
            resetAddModal();
            setAddOpen(true);
          }}
        >
          Add reviewer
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
          placeholder="Search name, email, organisation"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          Icon={<span className="wm-search" aria-hidden />}
          iconPosition="left"
        />
        {search.trim() ? (
          <button type="button" className={styles.clearSearch} onClick={() => setSearch('')}>
            Clear search
          </button>
        ) : null}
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
          data={filtered as unknown[]}
          columns={columns as unknown as IWuTableColumnDef<unknown>[]}
          variant="unstyled"
          size="default"
          tableLayout="fixed"
          sort={{ enabled: true }}
          NoDataContent={emptyState}
        />
      </div>

      <ConfirmModal
        open={deactivateTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivateTarget(null);
        }}
        title="Deactivate reviewer"
        description={
          deactivateTarget
            ? `${deactivateTarget.name} will lose access to Field and be removed from project QC.`
            : ''
        }
        confirmLabel="Deactivate"
        destructive
        onConfirm={() => {
          if (!deactivateTarget) return;
          deactivateAgent(deactivateTarget.id);
          showToast({ message: 'Reviewer deactivated', variant: 'success' });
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
          <WuModalHeader>Add reviewer</WuModalHeader>
          <WuModalContent>
            {addPhase === 'form' ? (
              <>
                <p className={styles.modalIntro}>
                  Invite a QC reviewer. We will create their QuestionPro subaccount, then email them
                  how to sign in. Assign them to projects from project Settings.
                </p>
                <div className={styles.modalField}>
                  <WuInput
                    variant="outlined"
                    placeholder="Reviewer name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </div>
                <div className={styles.modalField}>
                  <WuInput
                    variant="outlined"
                    placeholder="reviewer@example.com"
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
                  onClick={() => void submitNewReviewer()}
                >
                  {addBusy ? 'Please wait...' : 'Add reviewer'}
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
