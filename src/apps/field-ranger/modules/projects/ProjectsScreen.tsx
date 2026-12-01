'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { StatusBadge } from '@field-ranger/components/shared/StatusBadge';
import { TypeChip } from '@field-ranger/components/shared/TypeChip';
import { delay, mutate } from '@field-ranger/data/mock-store';
import { useFrPageClass } from '@field-ranger/hooks/useFrBodyClass';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { Agent, Project, StudyType } from '@field-ranger/types/models';

import styles from './ProjectsScreen.module.css';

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

function resolveAgentIdForUser(agents: Agent[], email: string): string | null {
  return agents.find((agent) => agent.email === email)?.id ?? null;
}

function contactCountForProject(projectId: string, contacts: { projectId: string }[]): number {
  return contacts.filter((c) => c.projectId === projectId).length;
}

function studyTypeSubLabel(type: StudyType): string {
  return type === 'SINGLE' ? 'Single survey' : 'Longitudinal';
}

function formatLastUpdated(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(value));
}

function dashIfEmpty(value: number): string {
  return value > 0 ? String(value) : '—';
}

type DeleteTarget =
  | { mode: 'single'; project: Project }
  | { mode: 'bulk'; projects: Project[] };

export function ProjectsScreen() {
  useFrPageClass('fr-projects-page');
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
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
    if (!term) return roleScopedProjects;
    return roleScopedProjects.filter((p) => {
      const haystack = [p.name, p.description, p.questionproSurveyName ?? ''].join(' ').toLowerCase();
      return haystack.includes(term);
    });
  }, [roleScopedProjects, search]);

  const openProject = useCallback(
    (project: Project) => {
      if (project.status === 'DRAFT') {
        navigate(`/projects/create?draft=${project.id}`);
        return;
      }
      const tab = isQc ? 'review' : 'overview';
      navigate(`/projects/${project.id}/${tab}`);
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

  const rowSelection: IWuTableRowSelection<Project> | undefined = isManager
    ? {
        isEnabled: true,
        selectedRows,
        onRowSelect: (next) => {
          setSelectedRows((prev) => (typeof next === 'function' ? next(prev) : next));
        },
        rowUniqueKey: 'id',
      }
    : undefined;

  const columns = useMemo(
    () =>
      [
      {
        accessorKey: 'name',
        header: 'Project Name',
        size: 260,
        minSize: 180,
        cell: ({ row }) => {
          const project = row.original;
          const muted = project.status === 'DRAFT' || project.status === 'PAUSED';
          return (
            <div
              role="button"
              tabIndex={0}
              className={styles.projectNameCell}
              onClick={() => openProject(project)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') openProject(project);
              }}
            >
              <div className={`${styles.projectName} ${muted ? styles.projectNameMuted : ''}`}>
                {project.name}
              </div>
              <div className={styles.projectSub}>{studyTypeSubLabel(project.studyType)}</div>
            </div>
          );
        },
      },
      {
        id: 'type',
        header: 'Type',
        size: 96,
        minSize: 80,
        cell: ({ row }) => (
          <div
            role="presentation"
            className={`${styles.rowCell} ${styles.chipCell}`}
            onClick={() => openProject(row.original)}
          >
            <TypeChip mode={row.original.collectionMode} />
          </div>
        ),
      },
      {
        id: 'contacts',
        header: () => <span className={styles.centerHeader}>Contacts</span>,
        size: 88,
        minSize: 72,
        cellAlign: 'center' as const,
        headerAlign: 'center' as const,
        cell: ({ row }) => (
          <div
            role="presentation"
            className={styles.numericCell}
            onClick={() => openProject(row.original)}
          >
            {row.original.collectionMode === 'ASSIGNED'
              ? dashIfEmpty(contactCountForProject(row.original.id, contacts))
              : '—'}
          </div>
        ),
      },
      {
        accessorKey: 'agentCount',
        header: () => <span className={styles.centerHeader}>Agents</span>,
        size: 80,
        minSize: 64,
        cellAlign: 'center' as const,
        headerAlign: 'center' as const,
        cell: ({ row }) => (
          <div
            role="presentation"
            className={styles.numericCell}
            onClick={() => openProject(row.original)}
          >
            {dashIfEmpty(row.original.agentCount)}
          </div>
        ),
      },
      {
        accessorKey: 'completedSubmissionCount',
        header: () => <span className={styles.centerHeader}>Submissions</span>,
        size: 104,
        minSize: 88,
        cellAlign: 'center' as const,
        headerAlign: 'center' as const,
        cell: ({ row }) => (
          <div
            role="presentation"
            className={styles.numericCell}
            onClick={() => openProject(row.original)}
          >
            {dashIfEmpty(row.original.completedSubmissionCount)}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        size: 100,
        minSize: 84,
        cell: ({ row }) => (
          <div
            role="presentation"
            className={`${styles.rowCell} ${styles.chipCell}`}
            onClick={() => openProject(row.original)}
          >
            <StatusBadge status={row.original.status} />
          </div>
        ),
      },
      {
        id: 'updated',
        header: 'Last Updated',
        size: 168,
        minSize: 140,
        cell: ({ row }) => (
          <div
            role="presentation"
            className={styles.rowCell}
            onClick={() => openProject(row.original)}
          >
            <span className={styles.lastUpdated}>
              {formatLastUpdated(row.original.updatedAt)}
            </span>
          </div>
        ),
      },
      ...(isManager
        ? [
            {
              id: 'delete',
              header: '',
              size: 52,
              minSize: 52,
              maxSize: 52,
              enableSorting: false,
              enableResizing: false,
              cell: ({ row }: { row: { original: Project } }) => (
                <div className={styles.deleteCell}>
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
                </div>
              ),
            },
          ]
        : []),
      ] as IWuTableColumnDef<Project>[],
    [contacts, isManager, openProject],
  );

  const emptyState = useMemo(() => {
    if (search.trim() && filteredProjects.length === 0) {
      return (
        <EmptyState
          title="No projects match your search"
          description="Try a different search term."
        />
      );
    }
    if (isQc) {
      return (
        <EmptyState
          title="No projects to review"
          description="Projects appear here once a manager adds you as their QC reviewer."
        />
      );
    }
    return (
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
  }, [filteredProjects.length, isQc, navigate, search]);

  const deleteDescription = useMemo(() => {
    if (!deleteTarget) return '';
    const names =
      deleteTarget.mode === 'single'
        ? deleteTarget.project.name
        : deleteTarget.projects.map((p) => p.name).join(', ');
    return `${names}\nThis cannot be undone.`;
  }, [deleteTarget]);

  if (loading) {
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

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Projects</h1>
        <p className={styles.pageSubtitle}>
          Create and manage offline data collection projects.
        </p>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <WuInput
            className={styles.searchInput}
            variant="outlined"
            placeholder="Search projects..."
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
        </div>
        {isManager ? (
          <WuButton
            variant="primary"
            Icon={<span aria-hidden>+</span>}
            onClick={() => navigate('/projects/create')}
          >
            Create Project
          </WuButton>
        ) : null}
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
          variant="bordered"
          size="compact"
          sort={{ enabled: true }}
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