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

export function ProjectsScreen() {
  useFrPageClass('fr-projects-page');
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const wick = useWickUILib();
  const { projects, contacts, agents, currentUser } = useMockStore();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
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

  const filteredProjects = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matched = !term
      ? roleScopedProjects
      : roleScopedProjects.filter((p) => {
          const haystack = [p.name, p.description, p.questionproSurveyName ?? '']
            .join(' ')
            .toLowerCase();
          return haystack.includes(term);
        });
    return [...matched].sort(
      (a, b) => STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status],
    );
  }, [roleScopedProjects, search]);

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
    const { WuChip } = wick;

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
            <button
              type="button"
              className={`${styles.projectName} ${muted ? styles.projectNameMuted : ''}`}
              onClick={() => openProject(project)}
            >
              {project.name}
            </button>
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
          <span className={styles.lastUpdated}>
            {formatLastUpdated(row.original.updatedAt)}
          </span>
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
          <span className={styles.typeText}>
            {row.original.collectionMode === 'OPEN' ? 'Open' : 'Assigned'}
          </span>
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
          <span className={styles.metricValue}>
            {row.original.collectionMode === 'ASSIGNED'
              ? dashIfEmpty(contactCountForProject(row.original.id, contacts))
              : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'agentCount',
        header: 'Agents',
        enableSorting: true,
        cellAlign: 'right' as const,
        headerAlign: 'right' as const,
        size: 90,
        minSize: 80,
        maxSize: 100,
        cell: ({ row }) => (
          <span className={styles.metricValue}>{dashIfEmpty(row.original.agentCount)}</span>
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
          <span className={styles.metricValue}>
            {dashIfEmpty(row.original.completedSubmissionCount)}
          </span>
        ),
      },
      ...(isManager
        ? [
            {
              id: 'actions',
              accessorKey: 'id',
              header: 'Actions',
              enableSorting: false,
              cellAlign: 'center' as const,
              headerAlign: 'center' as const,
              size: 64,
              minSize: 56,
              maxSize: 72,
              cell: ({ row }: { row: { original: Project } }) => (
                <button
                  type="button"
                  className={styles.deleteBtn}
                  aria-label={`Delete ${row.original.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget({ mode: 'single', project: row.original });
                  }}
                >
                  <span className="wm-delete" aria-hidden />
                </button>
              ),
            },
          ]
        : []),
    ] as IWuTableColumnDef<Project>[];
  }, [contacts, isManager, openProject, wick]);

  const deleteDescription = useMemo(() => {
    if (!deleteTarget) return '';
    const names =
      deleteTarget.mode === 'single'
        ? deleteTarget.project.name
        : deleteTarget.projects.map((p) => p.name).join(', ');
    return `${names}\nThis cannot be undone.`;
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

  const { WuButton, WuInput, WuTable } = wick;

  const emptyState =
    search.trim() && filteredProjects.length === 0 ? (
      <EmptyState
        title="No projects match your search"
        description="Try a different search term."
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
          <h1 className={styles.pageTitle}>Projects</h1>
          <p className={styles.pageSubtitle}>
            Create and manage offline data collection projects.
          </p>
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
        <div className={styles.toolbarStart}>
          <h2 className={styles.sectionTitle}>Your projects</h2>
        </div>
        <div className={styles.toolbarEnd}>
          <div className={styles.searchWrap}>
            <WuInput
              variant="outlined"
              placeholder="Search projects"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              Icon={<span className="wm-search" aria-hidden />}
              iconPosition="left"
            />
          </div>
        </div>
      </div>

      {isManager && selectedRows.length > 0 ? (
        <div className={styles.selectionBar}>
          <span className={styles.selectionCount}>{selectedRows.length} selected</span>
          <button
            type="button"
            className={styles.bulkDelete}
            onClick={() => setDeleteTarget({ mode: 'bulk', projects: selectedRows })}
          >
            Delete
          </button>
        </div>
      ) : null}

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
