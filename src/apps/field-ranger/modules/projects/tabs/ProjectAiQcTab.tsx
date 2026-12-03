'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { MetricCard } from '@field-ranger/components/shared/MetricCard';
import { QcStageChip } from '@field-ranger/components/shared/QcStageChip';
import { SegmentedTabs } from '@field-ranger/components/shared/SegmentedTabs';
import {
  applyHumanQcVerdict,
  delay,
  updateProjectQcConfig,
  undoQcDecision,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import { normalizeQc } from '@field-ranger/modules/projectWizard/wizardHelpers';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { QcCheck, QcConfig, QcVerdict } from '@field-ranger/types/models';

import styles from './ProjectAiQcTab.module.css';
import { RulesAutonomyPanel } from './RulesAutonomyPanel';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);

const VIEW_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'field-verification', label: 'Field verification' },
  { id: 'qc-agent', label: 'QC agent' },
  { id: 'agent-decisions', label: 'Agent decisions' },
  { id: 'needs-you', label: 'Needs you' },
  { id: 'rules', label: 'Rules & autonomy' },
];

export function ProjectAiQcTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { qcChecks, currentUser } = useMockStore();
  const { showToast } = useWuShowToast();

  const view = searchParams.get('view') ?? 'overview';
  const [syncing, setSyncing] = useState(false);
  const [drawerCheck, setDrawerCheck] = useState<QcCheck | null>(null);
  const [rules, setRules] = useState<QcConfig>(() => normalizeQc(project.qcConfig));
  const isManager = currentUser.role === 'MANAGER';

  useEffect(() => {
    setRules(normalizeQc(project.qcConfig));
  }, [project]);

  const projectChecks = useMemo(
    () => qcChecks.filter((c) => c.projectId === project.id),
    [qcChecks, project.id],
  );

  const needsYouCount = useMemo(
    () =>
      projectChecks.filter(
        (c) => c.stage === 'VERDICT_READY' || c.decision === 'PENDING_HUMAN',
      ).length,
    [projectChecks],
  );

  const overviewMetrics = useMemo(() => {
    const checking = projectChecks.filter(
      (c) => c.stage === 'QUEUED' || c.stage === 'CHECKING',
    ).length;
    const cleared = projectChecks.filter((c) => c.stage === 'CLEARED').length;
    const flagged = projectChecks.filter((c) => c.stage === 'FLAGGED').length;
    const calling = projectChecks.filter(
      (c) => c.stage === 'CALLING' || c.stage === 'CALL_DONE' || c.stage === 'CALL_FAILED',
    ).length;
    const decidedAi = projectChecks.filter(
      (c) => c.stage === 'DECIDED' && c.decision === 'AUTO_APPLIED',
    ).length;
    const decidedHuman = projectChecks.filter(
      (c) =>
        c.stage === 'DECIDED' &&
        (c.decision === 'HUMAN_APPLIED' || c.decision === 'HUMAN_OVERRIDDEN'),
    ).length;
    return {
      checking,
      cleared,
      flagged,
      calling,
      needsYou: needsYouCount,
      decided: decidedAi + decidedHuman,
      decidedAi,
      decidedHuman,
    };
  }, [needsYouCount, projectChecks]);

  const setView = useCallback(
    (id: string) => {
      const next = new URLSearchParams(searchParams);
      next.set('view', id);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const filteredChecks = useMemo(() => {
    switch (view) {
      case 'field-verification':
        return projectChecks.filter((c) => c.flags.length > 0);
      case 'qc-agent':
        return projectChecks;
      case 'agent-decisions':
        return projectChecks.filter(
          (c) => c.decision === 'AUTO_APPLIED' && c.stage === 'DECIDED',
        );
      case 'needs-you':
        return projectChecks.filter(
          (c) => c.stage === 'VERDICT_READY' || c.decision === 'PENDING_HUMAN',
        );
      default:
        return projectChecks.slice(0, 5);
    }
  }, [projectChecks, view]);

  const aiEnabled = project.qcConfig.enabled;

  const startSync = () => {
    if (!aiEnabled) {
      showToast({
        message: 'AI quality control is off for this project. It is set during project creation.',
        variant: 'info',
      });
      return;
    }
    setSyncing(true);
    void delay(800).then(() => {
      setSyncing(false);
      showToast({ message: 'Live sync started.', variant: 'success' });
    });
  };

  const applyVerdict = (checkId: string, verdict: QcVerdict) => {
    applyHumanQcVerdict(checkId, verdict);
    showToast({ message: `Verdict set to ${verdict.toLowerCase()}.`, variant: 'success' });
  };

  const saveRules = () => {
    void delay(300).then(() => {
      updateProjectQcConfig(project.id, normalizeQc(rules));
      showToast({ message: 'Rules saved.', variant: 'success' });
    });
  };

  const renderCheckRow = (check: QcCheck, showVerdictButtons = false) => (
    <div key={check.id} className={styles.row}>
      <div className={styles.rowTop}>
        <div>
          <div style={{ fontWeight: 500 }}>{check.respondentName}</div>
          <div style={{ fontSize: 12, color: 'var(--fr-gray-500)' }}>
            {check.agentName} · {formatRelativeTime(check.updatedAt)}
          </div>
        </div>
        <QcStageChip stage={check.stage} />
      </div>
      {check.flags.length > 0 ? (
        <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {check.flags.map((flag) => (
            <span
              key={flag.key}
              style={{
                fontSize: 12,
                padding: '2px 8px',
                borderRadius: 4,
                background:
                  flag.severity === 'HIGH' ? 'var(--fr-red-soft)' : 'var(--fr-yellow-soft)',
              }}
            >
              {flag.label}
            </span>
          ))}
        </div>
      ) : null}
      <div className={styles.rowActions}>
        <WuButton variant="link" onClick={() => setDrawerCheck(check)}>
          See the evidence
        </WuButton>
        {showVerdictButtons ? (
          <>
            {(['APPROVE', 'REJECT', 'REVERIFY'] as QcVerdict[]).map((verdict) => (
              <WuButton
                key={verdict}
                variant={check.verdict === verdict ? 'primary' : 'outline'}
                size="sm"
                onClick={() => applyVerdict(check.id, verdict)}
              >
                {verdict === 'REVERIFY' ? 'Re-verify' : verdict.charAt(0) + verdict.slice(1).toLowerCase()}
              </WuButton>
            ))}
            {view === 'needs-you' ? (
              <WuButton
                variant="link"
                onClick={() => {
                  undoQcDecision(check.id);
                  showToast({ message: 'Decision undone.', variant: 'success' });
                }}
              >
                Undo
              </WuButton>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );

  return (
    <div>
      <div className={styles.header}>
        <div className={styles.headerRow}>
          <div>
            <h2 className={styles.title}>AI Quality Control</h2>
            <p className={styles.subtitle}>
              An AI agent checks every response, calls respondents back when something looks off,
              and asks you only when it is unsure.
            </p>
          </div>
          <div className={styles.headerActions}>
            <div className={styles.statusGroup} aria-label="AI quality control status">
              <span
                className={`${styles.statusPill} ${
                  aiEnabled ? styles.statusOn : styles.statusOff
                }`}
              >
                {aiEnabled ? 'On' : 'Off'}
              </span>
              {aiEnabled ? <span className={styles.statusPillLive}>Live</span> : null}
            </div>
            <WuButton variant="primary" disabled={syncing || !aiEnabled} onClick={startSync}>
              {syncing ? 'Starting…' : 'Start live sync'}
            </WuButton>
          </div>
        </div>
      </div>

      <div className={styles.views}>
        <SegmentedTabs
          items={VIEW_TABS.map((tab) =>
            tab.id === 'needs-you' ? { ...tab, count: needsYouCount } : tab,
          )}
          activeId={view}
          onChange={setView}
        />
      </div>

      {view === 'rules' ? (
        <RulesAutonomyPanel
          project={project}
          rules={rules}
          setRules={setRules}
          canEdit={isManager}
          onReset={() => setRules(normalizeQc(project.qcConfig))}
          onSave={saveRules}
        />
      ) : view === 'overview' ? (
        <div>
          <div className={styles.metricRow}>
            <MetricCard
              label="Checking"
              value={String(overviewMetrics.checking)}
              subLabel="Queued and in progress"
              accent="blue"
            />
            <MetricCard
              label="Cleared"
              value={String(overviewMetrics.cleared)}
              subLabel="No flags raised"
              accent="green"
            />
            <MetricCard
              label="Flagged"
              value={String(overviewMetrics.flagged)}
              subLabel="Waiting for a call"
              accent="amber"
            />
            <MetricCard
              label="Calling"
              value={String(overviewMetrics.calling)}
              subLabel="Respondent call-backs"
              accent="purple"
            />
            <MetricCard
              label="Needs you"
              value={String(overviewMetrics.needsYou)}
              subLabel="Verdicts to confirm"
              accent="indigo"
            />
            <MetricCard
              label="Decided"
              value={String(overviewMetrics.decided)}
              subLabel={`${overviewMetrics.decidedAi} by the AI · ${overviewMetrics.decidedHuman} by you`}
              accent="gray"
            />
          </div>
          <div className={styles.panelRow}>
            <section className={styles.panel}>
              <h3 className={styles.panelTitle}>Activity</h3>
              <p className={styles.panelEmpty}>
                No activity yet. Checks, calls and decisions appear here as they happen.
              </p>
            </section>
            <section className={styles.panel}>
              <h3 className={styles.panelTitle}>Flag reasons</h3>
              <p className={styles.panelEmpty}>
                Nothing flagged. Reasons show up here once a response trips a rule.
              </p>
            </section>
          </div>
        </div>
      ) : filteredChecks.length === 0 ? (
        <EmptyState
          title={
            view === 'field-verification'
              ? 'Nothing flagged'
              : view === 'agent-decisions'
                ? 'The agent has not decided anything yet'
                : view === 'needs-you'
                  ? 'Nothing needs you'
                  : 'No checks yet'
          }
          description=""
        />
      ) : (
        <div className={styles.list}>
          {filteredChecks.map((c) =>
            renderCheckRow(c, view === 'agent-decisions' || view === 'needs-you'),
          )}
        </div>
      )}

      {drawerCheck ? (
        <div className={styles.drawer} role="dialog" aria-label="Response details">
          <WuButton variant="link" onClick={() => setDrawerCheck(null)}>
            Close
          </WuButton>
          <h3 className={styles.drawerTitle}>Response details</h3>
          <div className={styles.progress}>Flags → Call → Verdict</div>
          <div className={styles.section}>
            <strong>Flags</strong>
            {drawerCheck.flags.length === 0 ? (
              <p style={{ fontSize: 14 }}>Nothing tripped a rule on this response.</p>
            ) : (
              drawerCheck.flags.map((flag) => (
                <div key={flag.key} className={styles.flag}>
                  <div>
                    {flag.label} ({flag.severity}) · {flag.source}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--fr-gray-600)' }}>{flag.evidence}</div>
                </div>
              ))
            )}
          </div>
          <div className={styles.section}>
            <strong>Call</strong>
            <p style={{ fontSize: 14 }}>
              {drawerCheck.stage === 'CALLING'
                ? 'Demo: the AI agent would be calling the respondent (needs a real contact number).'
                : 'AI call-backs are demo-only until Contacts supply respondent numbers. For live verification, review responses in Quality Control.'}
            </p>
            <WuButton
              variant="outline"
              size="sm"
              disabled
              title="Held until contacts and assigned projects provide numbers"
            >
              AI call (not launched)
            </WuButton>
          </div>
          <div className={styles.section}>
            <strong>Verdict</strong>
            <p style={{ fontSize: 14 }}>
              AI verdict: {drawerCheck.verdict ?? 'Pending'} · Confidence:{' '}
              {drawerCheck.confidence ?? '—'}%
            </p>
          </div>
          <WuButton variant="outline" style={{ marginTop: 12 }}>
            Re-run checks
          </WuButton>
        </div>
      ) : null}
    </div>
  );
}