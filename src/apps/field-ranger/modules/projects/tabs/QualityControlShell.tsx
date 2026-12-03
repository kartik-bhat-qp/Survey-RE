'use client';

import { useMemo } from 'react';
import {
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';

import { SegmentedTabs } from '@field-ranger/components/shared/SegmentedTabs';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';

import styles from './QualityControlShell.module.css';

type QcSection = 'review' | 'ai';

export function QualityControlShell() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const outletContext = useOutletContext<ProjectOutletContext>();
  const { currentUser, qcChecks } = useMockStore();

  const isQcReviewer = currentUser.role === 'QC_REVIEWER';
  const canSeeAi = currentUser.role === 'MANAGER' || currentUser.isAdmin;

  const section: QcSection = location.pathname.includes('/quality-control/ai')
    ? 'ai'
    : 'review';

  const needsYouCount = useMemo(() => {
    if (!projectId) return 0;
    return qcChecks.filter(
      (check) =>
        check.projectId === projectId &&
        (check.stage === 'VERDICT_READY' || check.decision === 'PENDING_HUMAN'),
    ).length;
  }, [projectId, qcChecks]);

  if ((isQcReviewer || !canSeeAi) && section === 'ai') {
    return <Navigate to={`/projects/${projectId}/quality-control/review`} replace />;
  }

  return (
    <div className={styles.shell}>
      {canSeeAi ? (
        <div className={styles.sectionNav}>
          <SegmentedTabs
            items={[
              { id: 'review', label: 'Manual Review' },
              {
                id: 'ai',
                label: 'AI Quality Control',
                endIcon: <span className="wc-ai" aria-hidden />,
                count: needsYouCount,
              },
            ]}
            activeId={section}
            onChange={(id) => {
              if (!projectId) return;
              navigate(`/projects/${projectId}/quality-control/${id}`);
            }}
          />
        </div>
      ) : null}

      <div className={styles.content}>
        <Outlet context={outletContext} />
      </div>
    </div>
  );
}
