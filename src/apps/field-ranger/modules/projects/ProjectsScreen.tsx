'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { useWickUILib } from '@/components/ui/useWickUILib';
import { delay, mutate } from '@field-ranger/data/mock-store';
import { useFrPageClass } from '@field-ranger/hooks/useFrBodyClass';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { Agent, Project, ProjectStatus } from '@field-ranger/types/models';

import styles from './ProjectsScreen.module.css';

function resolveAgentIdForUser(agents: Agent[], email: string): string | null {
  return agents.find((agent) => agent.email === email)?.id ?? null;
}

function contactCountForProject(projectId: string, contacts: { projectId: string }[]): number {
  return contacts.filter((c) => c.projectId === projectId).length;
}

function dashIfEmpty(value: number): string {
  return value > 0 ? String(value) : '—';
}

/** Matches Surveys list date rhythm: "May 29 2026" */
function formatLastUpdated(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
    .format(new Date(value))
    .replace(',', '');
}

function statusLabel(status: ProjectStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'Active';
    case 'DRAFT':
      return 'Draft';
    case 'PAUSED':
      return 'Paused';
    case 'COMPLETED':
      return 'Completed';
    default:
      return status;
  }
}

function modeLabel(mode: Project['collectionMode']): string {
  return mode === 'OPEN' ? 'Open' : 'Assigned';
}

function submissionsLabel(count: number): string {
  if (count <= 0) return '0 submissions';
  return `${count} ${count === 1 ? 'submission' : 'submissions'}`;
}

function agentsLabel(count: number): string {
  if (count <= 0) return '0 agents';
  return `${count} ${count === 1 ? 'agent' : 'agents'}`;
}

function footerActionLabel(status: ProjectStatus): string {
  return status === 'DRAFT' ? 'Continue setup →' : 'Open project →';
}

/** Keep Active projects first when sorting by Status. */
const STATUS_SORT_ORDER: Record<ProjectStatus, number> = {
  ACTIVE: 0,
  DRAFT: 1,
  PAUSED: 2,
  COMPLETED: 3,
};

/** WickUI WuChip color tokens: success | warning | danger */
function statusChipColor(
  status: ProjectStatus,
): 'success' | 'warning' | 'danger' | undefined {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'DRAFT':
      return 'warning';
    case 'PAUSED':
      return 'danger';
    case 'COMPLETED':
      return undefined;
    default:
      return 'warning';
  }
}

type DeleteTarget =
  | { mode: 'single'; project: Project }
  | { mode: 'bulk'; projects: Project[] };

type ProjectsViewMode = 'list' | 'card';
type StatusFilter = 'ALL' | ProjectStatus;

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'DRAFT', label: 'Draft' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'PAUSED', label: 'Paused' },
  { id: 'COMPLETED', label: 'Completed' },
];

export function ProjectsScreen() {
  useFrPageClass('fr-projects-page');
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const wick = useWickUILib();
  const { projects, contacts, agents, currentUser } = useMockStore();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [viewMode, setViewMode] = useState<ProjectsViewMode>('card');
  const [selectedRows, setSelectedRows] = useState<Project[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const isManager = currentUser.role === 'MANAGER';
  const isQc = currentUser.role === 'QC_REVIEWER';

  useEffect(() => {
    let active = true;
    void delay(400).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const viewerAgentId = useMemo(
    () => resolveAgentIdForUser(agents, currentUser.email),
    [agents, currentUser.email],
  );

  const roleScopedProjects = useMemo(() => {
    if (isManager) return projects;
    if (isQc && viewerAgentId) {
      return projects.filter((p) => p.qcReviewerIds.includes(viewerAgentId));
    }
    return [];
  }, [projects, isManager, isQc, viewerAgentId]);

  const searchedProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return roleScopedProjects;
    return roleScopedProjects.filter((p) => {
      const haystack = [
        p.name,
        p.description,
        p.questionproSurveyName ?? '',
        statusLabel(p.status),
        modeLabel(p.collectionMode),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [roleScopedProjects, search]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: searchedProjects.length,
      DRAFT: 0,
      ACTIVE: 0,
      PAUSED: 0,
      COMPLETED: 0,
    };
    for (const project of searchedProjects) {
      counts[project.status] += 1;
    }
    return counts;
  }, [searchedProjects]);

  const filteredProjects = useMemo(() => {
    const matched =
      statusFilter === 'ALL'
        ? searchedProjects
        : searchedProjects.filter((p) => p.status === statusFilter);
    return [...matched].sort(
      (a, b) => STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status],
    );
  }, [searchedProjects, statusFilter]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setStatusFilter('ALL');
  }, []);

  const openProject = useCallback(
    (project: Project) => {
      if (project.status === 'DRAFT') {
        navigate(`/projects/create?draft=${project.id}`);
        return;
      }
      navigate(
        `/projects/${project.id}/${isQc ? 'quality-control/review' : 'overview'}`,
      );
    },
    [navigate, isQc],
  );

  const performDelete = useCallback(
    (ids: string[]) => {
      try {
        mutate((draft) => {
          draft.projects = draft.projects.filter((p) => !ids.includes(p.id));
          draft.contacts = draft.contacts.filter((c) => !ids.includes(c.projectId));
        });
        setSelectedRows((prev) => prev.filter((row) => !ids.includes(row.id)));
        showToast({
          message: ids.length === 1 ? 'Project deleted.' : 'Projects deleted.',
          variant: 'success',
        });
      } catch {
        showToast({ message: 'Failed to delete project(s).', variant: 'error' });
      }
    },
    [showToast],
  );

  const onRowSelect = useCallback(
    (next: Project[] | ((prev: Project[]) => Project[])) => {
      setSelectedRows((prev) => (typeof next === 'function' ? next(prev) : next));
    },
    [],
  );

  const editProject = useCallback(
    (project: Project) => {
      if (project.status === 'DRAFT') {
        navigate(`/projects/create?draft=${project.id}`);
        return;
      }
      navigate(`/projects/${project.id}/settings`);
    },
    [navigate],
  );

  const setProjectsViewMode = useCallback((mode: ProjectsViewMode) => {
    setViewMode(mode);
    if (mode === 'card') setSelectedRows([]);
  }, []);

  const rowSelection = useMemo<IWuTableRowSelection<Project> | undefined>(() => {
    if (!isManager) return undefined;
    return {
      isEnabled: true,
      selectedRows,
      onRowSelect,
      rowUniqueKey: 'id',
    };
  }, [isManager, onRowSelect, selectedRows]);

  const columns = useMemo(() => {
    if (!wick) return [] as IWuTableColumnDef<Project>[];
    const { WuButton, WuChip, WuSubtext, WuText } = wick;

    return [
      {
        accessorKey: 'name',
        header: 'Project',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 360,
        minSize: 240,
        cell: ({ row }) => {
          const project = row.original;
          const muted = project.status === 'DRAFT' || project.status === 'PAUSED';
          return (
            <WuButton
              variant="link"
              className={muted ? styles.projectNameMuted : undefined}
              onClick={() => openProject(project)}
            >
              {project.name}
            </WuButton>
          );
        },
      },
      {
        accessorKey: 'updatedAt',
        header: 'Last Updated',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 130,
        minSize: 120,
        maxSize: 140,
        cell: ({ row }) => (
          <WuSubtext size="sm" as="span" className={styles.lastUpdated}>
            {formatLastUpdated(row.original.updatedAt)}
          </WuSubtext>
        ),
      },
      {
        id: 'type',
        accessorKey: 'collectionMode',
        header: 'Type',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 100,
        minSize: 90,
        maxSize: 110,
        cell: ({ row }) => (
          <WuText size="sm" as="span" className={styles.typeText}>
            {modeLabel(row.original.collectionMode)}
          </WuText>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        enableSorting: true,
        sortingFn: (rowA, rowB) =>
          STATUS_SORT_ORDER[rowA.original.status] - STATUS_SORT_ORDER[rowB.original.status],
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 120,
        minSize: 110,
        maxSize: 130,
        cell: ({ row }) => {
          const color = statusChipColor(row.original.status);
          return (
            <WuChip
              size="md"
              color={color}
              variant={color ? 'primary' : 'secondary'}
              title={statusLabel(row.original.status)}
            >
              {statusLabel(row.original.status)}
            </WuChip>
          );
        },
      },
      {
        id: 'contacts',
        accessorFn: (row: Project) =>
          row.collectionMode === 'ASSIGNED'
            ? contactCountForProject(row.id, contacts)
            : -1,
        header: 'Contacts',
        enableSorting: true,
        cellAlign: 'right' as const,
        headerAlign: 'right' as const,
        size: 100,
        minSize: 90,
        maxSize: 110,
        cell: ({ row }) => (
          <WuText size="sm" as="span" className={styles.metricValue}>
            {row.original.collectionMode === 'ASSIGNED'
              ? dashIfEmpty(contactCountForProject(row.original.id, contacts))
              : '—'}
          </WuText>
        ),
      },
      {
        accessorKey: 'agentCount',
        header: 'Field Team',
        enableSorting: true,
        cellAlign: 'right' as const,
        headerAlign: 'right' as const,
        size: 90,
        minSize: 80,
        maxSize: 100,
        cell: ({ row }) => (
          <WuText size="sm" as="span" className={styles.metricValue}>
            {dashIfEmpty(row.original.agentCount)}
          </WuText>
        ),
      },
      {
        accessorKey: 'completedSubmissionCount',
        header: 'Submissions',
        enableSorting: true,
        cellAlign: 'right' as const,
        headerAlign: 'right' as const,
        size: 110,
        minSize: 100,
        maxSize: 120,
        cell: ({ row }) => (
          <WuText size="sm" as="span" className={styles.metricValue}>
            {dashIfEmpty(row.original.completedSubmissionCount)}
          </WuText>
        ),
      },
      ...(isManager
        ? [
            {
              id: 'actions',
              accessorKey: 'id',
              header: '',
              enableSorting: false,
              cellAlign: 'center' as const,
              headerAlign: 'center' as const,
              size: 56,
              minSize: 48,
              maxSize: 64,
              cell: ({ row }: { row: { original: Project } }) => (
                <div className={styles.rowDeleteAction}>
                  <WuButton
                    iconOnly
                    size="sm"
                    variant="secondary"
                    color="error"
                    aria-label={`Delete ${row.original.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget({ mode: 'single', project: row.original });
                    }}
                    Icon={<span className="wm-delete" aria-hidden />}
                  />
                </div>
              ),
            },
          ]
        : []),
    ] as IWuTableColumnDef<Project>[];
  }, [contacts, isManager, openProject, wick]);

  const deleteDescription = useMemo(() => {
    if (!deleteTarget) return '';
    if (deleteTarget.mode === 'single') {
      return `Delete “${deleteTarget.project.name}”? This cannot be undone.`;
    }
    const names = deleteTarget.projects.map((p) => p.name).join(', ');
    return `Delete ${deleteTarget.projects.length} projects (${names})? This cannot be undone.`;
  }, [deleteTarget]);

  if (loading || !wick) {
    return (
      <PageContainer>
        <div className={styles.skeletonHeader}>
          <SkeletonBar height={28} width="280px" />
          <div style={{ marginTop: 8 }}>
            <SkeletonBar height={16} width="420px" />
          </div>
        </div>
        <div className={styles.skeletonToolbar}>
          <SkeletonBar height={36} width={288} />
        </div>
        <SkeletonBar height={320} />
      </PageContainer>
    );
  }

  const {
    WuButton,
    WuCard,
    WuCardFooter,
    WuCardHeader,
    WuChip,
    WuHeading,
    WuInput,
    WuSegmentedSelector,
    WuSegmentedSelectorItem,
    WuSubtext,
    WuTable,
    WuText,
  } = wick;

  const hasActiveFilters = Boolean(search.trim()) || statusFilter !== 'ALL';
  const emptyState =
    filteredProjects.length === 0 && (hasActiveFilters || roleScopedProjects.length > 0) ? (
      <EmptyState
        title={
          search.trim()
            ? 'No projects match your search'
            : statusFilter === 'ALL'
              ? 'No projects match these filters'
              : `No ${statusLabel(statusFilter).toLowerCase()} projects`
        }
        description={
          search.trim()
            ? `Nothing for “${search.trim()}”.`
            : statusFilter === 'ALL'
              ? 'Try clearing your filters.'
              : `No projects in ${statusLabel(statusFilter)}.`
        }
        action={
          <WuButton variant="secondary" onClick={clearFilters}>
            Clear filters
          </WuButton>
        }
      />
    ) : isQc ? (
      <EmptyState
        title="No projects to review"
        description="Projects appear here once a manager adds you as their QC reviewer."
      />
    ) : (
      <EmptyState
        title="No projects yet"
        description="Create your first project to get started."
        action={
          <WuButton variant="primary" onClick={() => navigate('/projects/create')}>
            Create Project
          </WuButton>
        }
      />
    );

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderText}>
          <WuHeading size="xl" className={styles.pageTitle}>
            Projects
          </WuHeading>
          <WuSubtext size="md" className={styles.pageSubtitle}>
            Create and manage offline data collection projects.
          </WuSubtext>
        </div>
        {isManager ? (
          <WuButton
            variant="primary"
            Icon={<span className="wm-add" aria-hidden />}
            onClick={() => navigate('/projects/create')}
          >
            Create Project
          </WuButton>
        ) : null}
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <WuInput
            variant="outlined"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            Icon={<span className="wm-search" aria-hidden />}
            iconPosition="left"
          />
          {search ? (
            <WuButton
              iconOnly
              size="sm"
              variant="secondary"
              className={styles.searchClear}
              aria-label="Clear search"
              onClick={() => setSearch('')}
              Icon={<span className="wm-close" aria-hidden />}
            />
          ) : null}
        </div>
        <WuSegmentedSelector
          className={styles.viewToggle}
          value={viewMode}
          onChange={(value) => {
            if (value === 'card' || value === 'list') setProjectsViewMode(value);
          }}
          size="sm"
          iconOnly
          aria-label="View"
        >
          <WuSegmentedSelectorItem value="card" aria-label="Card view">
            <span className="wm-grid-view" aria-hidden />
          </WuSegmentedSelectorItem>
          <WuSegmentedSelectorItem value="list" aria-label="List view">
            <span className="wm-view-list" aria-hidden />
          </WuSegmentedSelectorItem>
        </WuSegmentedSelector>
      </div>

      <div className={styles.filterRow} role="group" aria-label="Filter by status">
        {STATUS_FILTERS.map((filter) => {
          const active = statusFilter === filter.id;
          return (
            <WuChip
              key={filter.id}
              size="md"
              shape="rounded"
              variant={active ? 'primary' : 'secondary'}
              selected={active}
              aria-pressed={active}
              onClick={() => setStatusFilter(filter.id)}
            >
              {filter.label} {statusCounts[filter.id]}
            </WuChip>
          );
        })}
      </div>

      {isManager && selectedRows.length > 0 ? (
        <div className={styles.selectionBar}>
          <WuText size="sm" as="span" className={styles.selectionCount}>
            {selectedRows.length} selected
          </WuText>
          <WuButton
            variant="link"
            color="error"
            onClick={() => setDeleteTarget({ mode: 'bulk', projects: selectedRows })}
          >
            Delete
          </WuButton>
        </div>
      ) : null}

      {viewMode === 'list' ? (
        <div className={styles.tableWrap}>
          <WuTable
            data={filteredProjects as unknown[]}
            columns={columns as unknown as IWuTableColumnDef<unknown>[]}
            variant="unstyled"
            size="default"
            tableLayout="fixed"
            sort={{ enabled: true, defaultSort: { id: 'status', desc: false } }}
            rowSelection={
              rowSelection
                ? (rowSelection as unknown as IWuTableRowSelection<unknown>)
                : undefined
            }
            NoDataContent={emptyState}
          />
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className={styles.emptyWrap}>{emptyState}</div>
      ) : (
        <div className={styles.cardGrid}>
          {filteredProjects.map((project) => {
            const muted = project.status === 'DRAFT' || project.status === 'PAUSED';
            const mode = modeLabel(project.collectionMode);
            const statusColor = statusChipColor(project.status);

            return (
              <WuCard
                key={project.id}
                rounded
                role="button"
                tabIndex={0}
                className={styles.projectCard}
                onClick={() => openProject(project)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openProject(project);
                  }
                }}
              >
                <WuCardHeader className={styles.cardHeader}>
                  <div className={styles.cardTop}>
                    <div className={styles.cardChips}>
                      <WuChip
                        size="sm"
                        shape="rounded"
                        color={statusColor}
                        variant={statusColor ? 'primary' : 'secondary'}
                      >
                        {statusLabel(project.status)}
                      </WuChip>
                      <WuChip size="sm" shape="rounded" variant="secondary">
                        <span
                          className={`${styles.modeChipIcon} ${
                            project.collectionMode === 'OPEN' ? 'wm-public' : 'wm-assignment'
                          }`}
                          aria-hidden
                        />
                        {mode}
                      </WuChip>
                    </div>

                    {isManager ? (
                      <div
                        className={styles.quickActions}
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => event.stopPropagation()}
                      >
                        <WuButton
                          iconOnly
                          size="sm"
                          variant="secondary"
                          aria-label={`Open ${project.name}`}
                          title="Open"
                          onClick={() => openProject(project)}
                          Icon={<span className="wm-open-in-new" aria-hidden />}
                        />
                        <WuButton
                          iconOnly
                          size="sm"
                          variant="secondary"
                          aria-label={`Edit ${project.name}`}
                          title="Edit"
                          onClick={() => editProject(project)}
                          Icon={<span className="wm-edit" aria-hidden />}
                        />
                        <WuButton
                          iconOnly
                          size="sm"
                          variant="secondary"
                          color="error"
                          aria-label={`Delete ${project.name}`}
                          title="Delete"
                          onClick={() => setDeleteTarget({ mode: 'single', project })}
                          Icon={<span className="wm-delete" aria-hidden />}
                        />
                      </div>
                    ) : null}
                  </div>

                  <WuHeading
                    size="sm"
                    className={`${styles.cardName} ${muted ? styles.cardNameMuted : ''}`}
                  >
                    {project.name}
                  </WuHeading>
                </WuCardHeader>

                <div className={styles.cardBody}>
                  <WuSubtext size="sm" as="p" className={styles.cardMeta}>
                    <span
                      className={`${styles.cardMetaIcon} ${
                        project.collectionMode === 'OPEN' ? 'wm-groups' : 'wm-contacts'
                      }`}
                      aria-hidden
                    />
                    <span>{agentsLabel(project.agentCount)}</span>
                    <span className={styles.cardMetaDot} aria-hidden>
                      ·
                    </span>
                    <span>{submissionsLabel(project.completedSubmissionCount)}</span>
                  </WuSubtext>
                </div>

                <WuCardFooter className={styles.cardFooter}>
                  <WuSubtext size="sm" as="span" className={styles.cardUpdated}>
                    <span className={`${styles.cardUpdatedIcon} wm-schedule`} aria-hidden />
                    Updated {formatRelativeTime(project.updatedAt)}
                  </WuSubtext>
                  <WuButton
                    variant="link"
                    size="sm"
                    className={`${styles.cardFooterAction}${
                      project.status === 'DRAFT' ? ` ${styles.cardFooterActionMuted}` : ''
                    }`}
                    onClick={(event) => {
                      event.stopPropagation();
                      openProject(project);
                    }}
                  >
                    {footerActionLabel(project.status)}
                  </WuButton>
                </WuCardFooter>
              </WuCard>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete project"
        description={deleteDescription}
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.mode === 'single') {
            performDelete([deleteTarget.project.id]);
          } else {
            performDelete(deleteTarget.projects.map((p) => p.id));
          }
        }}
      />
    </PageContainer>
  );
}
