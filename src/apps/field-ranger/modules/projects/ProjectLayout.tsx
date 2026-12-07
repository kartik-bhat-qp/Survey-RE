'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { Breadcrumb } from '@field-ranger/components/shared/Breadcrumb';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { MetaPill } from '@field-ranger/components/shared/MetaPill';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { StatusBadge } from '@field-ranger/components/shared/StatusBadge';
import { UnderlineTabs, type UnderlineTabItem } from '@field-ranger/components/shared/UnderlineTabs';
import { delay, mutate } from '@field-ranger/data/mock-store';
import { useFrPageClass } from '@field-ranger/hooks/useFrBodyClass';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import type { CollectionMode, Project, StudyType } from '@field-ranger/types/models';

import styles from './ProjectLayout.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuTooltip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTooltip })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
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
const WuFormGroup = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuFormGroup })),
  { ssr: false },
);
const WuLabel = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuLabel })),
  { ssr: false },
);

const MANAGER_TABS: UnderlineTabItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'locations', label: 'Locations' },
  { id: 'agents', label: 'Field Team' },
  { id: 'quality-control', label: 'Quality Control' },
  { id: 'disputes', label: 'Disputes' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'settings', label: 'Settings' },
];

/** QC reviewers: manual Quality Control only. */
const QC_TABS: UnderlineTabItem[] = [
  { id: 'quality-control', label: 'Quality Control' },
  { id: 'disputes', label: 'Disputes' },
];

function studyTypeLabel(type: StudyType): string {
  return type === 'SINGLE' ? 'Single' : 'Longitudinal';
}

function collectionModeLabel(mode: CollectionMode): string {
  return mode === 'OPEN' ? 'Open' : 'Assigned';
}

function formatOptionalDate(value: string | null): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}

function endDateMeta(endDate: string | null): { text: string; overdue: boolean } | null {
  if (!endDate) return null;
  const end = new Date(endDate);
  const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  if (days < 0) {
    return { text: `${Math.abs(days)} days overdue`, overdue: true };
  }
  return { text: `${days} days remaining`, overdue: false };
}

export function ProjectLayout() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useWuShowToast();
  const { projects, currentUser } = useMockStore();
  useFrPageClass('fr-project-detail-page');

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    startDate: '',
    endDate: '',
  });

  const project = useMemo(
    () => projects.find((p) => p.id === projectId) ?? null,
    [projects, projectId],
  );

  const isManager = currentUser.role === 'MANAGER';
  const isQc = currentUser.role === 'QC_REVIEWER';

  const tabs = useMemo((): UnderlineTabItem[] => {
    // QC reviewers only get Quality Control + Disputes.
    if (isQc) return QC_TABS;
    if (project?.collectionMode === 'ASSIGNED') return MANAGER_TABS;
    return MANAGER_TABS.filter((tab) => tab.id !== 'contacts');
  }, [isQc, project?.collectionMode]);

  const activeTabId = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.includes('quality-control') || parts.includes('review') || parts.includes('ai-qc')) {
      return 'quality-control';
    }
    const last = parts[parts.length - 1] ?? 'overview';
    const known = tabs.some((t) => t.id === last);
    if (known) return last;
    if (parts.includes('agents') && parts[parts.length - 2] === 'agents') {
      return 'agents';
    }
    return isQc ? 'quality-control' : 'overview';
  }, [location.pathname, tabs, isQc]);

  useEffect(() => {
    let active = true;
    void delay(400).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (project && editOpen) {
      setEditForm({
        name: project.name,
        description: project.description,
        startDate: project.startDate ?? '',
        endDate: project.endDate ?? '',
      });
    }
  }, [project, editOpen]);

  useEffect(() => {
    if (!project) return;
    const allowed = new Set(tabs.map((t) => t.id));
    if (!allowed.has(activeTabId)) {
      navigate(
        isQc
          ? `/projects/${project.id}/quality-control/review`
          : `/projects/${project.id}/overview`,
        {
          replace: true,
        },
      );
    }
  }, [activeTabId, tabs, navigate, project, isQc]);

  const onTabChange = useCallback(
    (tabId: string) => {
      if (!projectId) return;
      if (tabId === 'quality-control') {
        navigate(`/projects/${projectId}/quality-control/review`);
        return;
      }
      navigate(`/projects/${projectId}/${tabId}`);
    },
    [navigate, projectId],
  );

  const handleSync = useCallback(() => {
    if (!project || syncing) return;
    setSyncing(true);
    void delay(800).then(() => {
      mutate((draft) => {
        const target = draft.projects.find((p) => p.id === project.id);
        if (target) {
          target.lastSyncedAt = new Date().toISOString();
        }
      });
      setSyncing(false);
      showToast({ message: 'Responses synced', variant: 'success' });
    });
  }, [project, showToast, syncing]);

  const saveEdit = useCallback(() => {
    if (!project) return;
    const name = editForm.name.trim();
    if (!name) return;
    mutate((draft) => {
      const target = draft.projects.find((p) => p.id === project.id);
      if (!target) return;
      target.name = name.slice(0, 128);
      target.description = editForm.description.trim().slice(0, 300);
      target.startDate = editForm.startDate || null;
      target.endDate = editForm.endDate || null;
      target.updatedAt = new Date().toISOString();
    });
    setEditOpen(false);
    showToast({ message: 'Project updated', variant: 'success' });
  }, [editForm, project, showToast]);

  const resumeProject = useCallback(() => {
    if (!project || project.status !== 'PAUSED') return;
    mutate((draft) => {
      const target = draft.projects.find((p) => p.id === project.id);
      if (target) {
        target.status = 'ACTIVE';
        target.updatedAt = new Date().toISOString();
      }
    });
    showToast({ message: 'Project resumed', variant: 'success' });
  }, [project, showToast]);

  if (!project) {
    return (
      <PageContainer variant="projectDetail">
        <div className={styles.notFound}>
          <EmptyState
            title="Project not found"
            description="This project may have been removed."
            action={
              <WuButton variant="outline" onClick={() => navigate('/projects')}>
                Back to Projects
              </WuButton>
            }
          />
        </div>
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer variant="projectDetail">
        <div className={styles.skeletonBlock}>
          <SkeletonBar height={14} width={180} />
        </div>
        <SkeletonBar height={36} width="60%" />
        <div style={{ marginTop: 12 }}>
          <SkeletonBar height={14} width="48%" />
        </div>
        <div style={{ marginTop: 12 }}>
          <SkeletonBar height={14} width={320} />
        </div>
      </PageContainer>
    );
  }

  const displayTitle = project.name.length > 128 ? `${project.name.slice(0, 128)}…` : project.name;
  const displayDescription =
    project.description.length > 300
      ? `${project.description.slice(0, 300)}…`
      : project.description;
  const endMeta = endDateMeta(project.endDate);
  const dateRange = `${formatOptionalDate(project.startDate)} – ${formatOptionalDate(project.endDate)}`;

  return (
    <PageContainer variant="projectDetail">
      <div className={styles.breadcrumbRow}>
        <Breadcrumb
          items={[
            {
              id: 'projects',
              label: 'Projects',
              onClick: () => navigate('/projects'),
            },
            { id: 'current', label: project.name },
          ]}
        />
      </div>

      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{displayTitle}</h1>
          </div>
          {displayDescription ? <p className={styles.description}>{displayDescription}</p> : null}
          <div className={styles.metaRow}>
            <StatusBadge status={project.status} />
            <MetaPill>{studyTypeLabel(project.studyType)}</MetaPill>
            <MetaPill>{collectionModeLabel(project.collectionMode)}</MetaPill>
            {project.startDate || project.endDate ? (
              <MetaPill>{dateRange}</MetaPill>
            ) : null}
            {endMeta ? (
              <MetaPill color={endMeta.overdue ? 'danger' : undefined}>
                {endMeta.text}
              </MetaPill>
            ) : null}
          </div>
          {project.questionproSurveyName ? (
            <p className={styles.surveyLine}>
              Survey:{' '}
              <button
                type="button"
                className={styles.surveyLink}
                onClick={() =>
                  showToast({ message: 'Opening linked QuestionPro survey…', variant: 'info' })
                }
              >
                {project.questionproSurveyName}
              </button>
            </p>
          ) : null}
        </div>

        {isManager ? (
          <div className={styles.headerRight}>
            <div className={styles.actionRow}>
              <WuTooltip
                Content={syncing ? 'Syncing…' : 'Sync Responses'}
                position={{ side: 'bottom' }}
              >
                <WuButton
                  variant="outlined"
                  size="md"
                  iconOnly
                  shape="rounded"
                  aria-label={syncing ? 'Syncing responses' : 'Sync Responses'}
                  Icon={<span className="wm-sync" aria-hidden />}
                  loading={syncing}
                  disabled={syncing}
                  onClick={handleSync}
                />
              </WuTooltip>
              <WuTooltip Content="Edit Project" position={{ side: 'bottom' }}>
                <WuButton
                  variant="outlined"
                  size="md"
                  iconOnly
                  shape="rounded"
                  aria-label="Edit Project"
                  Icon={<span className="wm-edit" aria-hidden />}
                  onClick={() => setEditOpen(true)}
                />
              </WuTooltip>
              {project.status === 'PAUSED' ? (
                <WuButton variant="outlined" onClick={resumeProject}>
                  Resume
                </WuButton>
              ) : null}
            </div>
            <div className={styles.syncMeta} aria-live="polite">
              Last synced{' '}
              <span className={styles.syncMetaValue}>
                {project.lastSyncedAt ? formatRelativeTime(project.lastSyncedAt) : 'Never'}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      <div className={styles.tabsRow}>
        <UnderlineTabs items={tabs} activeId={activeTabId} onChange={onTabChange} />
      </div>

      <div className={styles.tabContent}>
        <Outlet context={{ project }} />
      </div>

      {editOpen ? (
        <WuModal
          open={editOpen}
          onOpenChange={setEditOpen}
          color="primary"
          size="lg"
          maxWidth={720}
        >
          <WuModalHeader>Edit Project</WuModalHeader>
          <WuModalContent>
            <div className={styles.editForm}>
              <WuFormGroup
                Label={<WuLabel>Project Name</WuLabel>}
                Input={
                  <WuInput
                    variant="outlined"
                    value={editForm.name}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  />
                }
              />
              <WuFormGroup
                Label={<WuLabel>Description</WuLabel>}
                Input={
                  <WuTextarea
                    value={editForm.description}
                    onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                    rows={3}
                  />
                }
              />
              <div className={styles.editFormRow}>
                <WuFormGroup
                  Label={<WuLabel>Start Date</WuLabel>}
                  Input={
                    <WuInput
                      type="date"
                      variant="outlined"
                      value={editForm.startDate}
                      onChange={(e) => setEditForm((f) => ({ ...f, startDate: e.target.value }))}
                    />
                  }
                />
                <WuFormGroup
                  Label={<WuLabel>End Date</WuLabel>}
                  Input={
                    <WuInput
                      type="date"
                      variant="outlined"
                      value={editForm.endDate}
                      min={editForm.startDate || undefined}
                      onChange={(e) => setEditForm((f) => ({ ...f, endDate: e.target.value }))}
                    />
                  }
                />
              </div>
              <div className={styles.editFormRow}>
                <WuFormGroup
                  Label={<WuLabel>Study type</WuLabel>}
                  Input={
                    <WuInput
                      variant="outlined"
                      value={studyTypeLabel(project.studyType)}
                      readonly
                      aria-readonly="true"
                    />
                  }
                />
                <WuFormGroup
                  Label={<WuLabel>Collection mode</WuLabel>}
                  Input={
                    <WuInput
                      variant="outlined"
                      value={collectionModeLabel(project.collectionMode)}
                      readonly
                      aria-readonly="true"
                    />
                  }
                />
              </div>
            </div>
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton variant="primary" onClick={saveEdit}>
              Save
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

    </PageContainer>
  );
}

export type ProjectOutletContext = { project: Project };