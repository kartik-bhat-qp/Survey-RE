'use client';

import dynamic from 'next/dynamic';
import type { Dispatch, SetStateAction } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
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
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { QcAutonomy, QcCheck, QcConfig, QcVerdict } from '@field-ranger/types/models';

import styles from './ProjectAiQcTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuToggle = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToggle })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuSlider = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSlider })),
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

const AUTONOMY_LABEL: Record<QcAutonomy, string> = {
  SHADOW: 'Shadow',
  ASSIST: 'Assist',
  AUTOPILOT: 'Autopilot',
};

export function ProjectAiQcTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { qcChecks, currentUser } = useMockStore();
  const { showToast } = useWuShowToast();

  const view = searchParams.get('view') ?? 'overview';
  const [syncing, setSyncing] = useState(false);
  const [drawerCheck, setDrawerCheck] = useState<QcCheck | null>(null);
  const [rules, setRules] = useState<QcConfig>({ ...project.qcConfig });
  const isManager = currentUser.role === 'MANAGER';

  useEffect(() => {
    setRules({ ...project.qcConfig });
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

  const startSync = () => {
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
      updateProjectQcConfig(project.id, rules);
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
      <div className={styles.adminBanner} role="status">
        <strong>Admin demo only — not launched.</strong> AI QC call-backs need real respondent
        numbers from Contacts and assigned projects. Until then, use{' '}
        <strong>Quality Control</strong> → Call to verify respondents yourself in the browser.
      </div>
      <div className={styles.header}>
        <div className={styles.headerRow}>
          <div>
            <h2 className={styles.title}>AI Quality Control</h2>
            <p className={styles.subtitle}>
              Prototype of an AI agent that checks responses and can call respondents back. Kept
              admin-only until contacts and assigned projects supply real numbers.
            </p>
            <p className={styles.statusLine}>Demo data only · not watching live production.</p>
          </div>
          <div className={styles.headerActions}>
            <span className={styles.badge}>{AUTONOMY_LABEL[project.qcConfig.autonomy]}</span>
            <WuButton variant="secondary" disabled={syncing} onClick={startSync}>
              {syncing ? 'Starting…' : 'Start live sync'}
            </WuButton>
            <span className={styles.statusLine}>Admin demo · rules editable here</span>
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
        <div>
          <p style={{ fontSize: 14, color: 'var(--fr-gray-600)' }}>
            {isManager
              ? 'Decide what the agent looks for and how much it may do on its own.'
              : 'Read only. A manager sets these rules.'}
          </p>
          <div className={styles.row} style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>AI quality control on</span>
              <WuToggle
                checked={rules.enabled}
                disabled={!isManager}
                onChange={(checked) => setRules((r) => ({ ...r, enabled: checked }))}
              />
            </div>
            <div style={{ marginTop: 16 }}>
              <WuSlider
                min={50}
                max={95}
                step={1}
                value={rules.escalationThreshold}
                disabled={!isManager}
                onValueChange={(value) =>
                  setRules((r) => ({
                    ...r,
                    escalationThreshold: typeof value === 'number' ? value : r.escalationThreshold,
                  }))
                }
                marks={[
                  { value: 50, label: '50% · asks rarely' },
                  { value: 95, label: '95% · asks often' },
                ]}
              />
            </div>
            <WuFormFields rules={rules} setRules={setRules} disabled={!isManager} />
            {isManager ? (
              <div className={styles.rulesFooter}>
                <WuButton
                  variant="outline"
                  onClick={() => setRules({ ...project.qcConfig })}
                >
                  Reset
                </WuButton>
                <WuButton variant="primary" onClick={saveRules}>
                  Save
                </WuButton>
              </div>
            ) : null}
          </div>
        </div>
      ) : view === 'overview' ? (
        <div>
          <p style={{ fontSize: 14, color: 'var(--fr-gray-600)' }}>
            Checked: {projectChecks.filter((c) => c.stage === 'CLEARED').length} · Flagged:{' '}
            {projectChecks.filter((c) => c.flags.length > 0).length} · Needs you: {needsYouCount}
          </p>
          <h3 style={{ fontSize: 16, marginTop: 16 }}>Most recent checks</h3>
          <div className={styles.list}>{filteredChecks.map((c) => renderCheckRow(c))}</div>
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
                : 'AI call-backs are demo-only until Contacts supply respondent numbers. For live verification, use Quality Control → Call the respondent yourself.'}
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

function WuFormFields({
  rules,
  setRules,
  disabled,
}: {
  rules: QcConfig;
  setRules: Dispatch<SetStateAction<QcConfig>>;
  disabled: boolean;
}) {
  return (
    <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
        Flag interviews that were too fast
        <WuToggle
          checked={rules.speedingEnabled}
          disabled={disabled}
          onChange={(checked) => setRules((r) => ({ ...r, speedingEnabled: checked }))}
        />
      </label>
      <WuInput
        variant="outlined"
        type="number"
        disabled={disabled}
        value={String(rules.speedingBelowPercent)}
        onChange={(e) =>
          setRules((r) => ({ ...r, speedingBelowPercent: Number(e.target.value) || 0 }))
        }
      />
      <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
        Have the AI review every answer
        <WuToggle
          checked={rules.aiAnswerReviewEnabled}
          disabled={disabled}
          onChange={(checked) => setRules((r) => ({ ...r, aiAnswerReviewEnabled: checked }))}
        />
      </label>
      <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
        Use QuestionPro
        <WuToggle
          checked={rules.questionproSignalsEnabled}
          disabled={disabled}
          onChange={(checked) => setRules((r) => ({ ...r, questionproSignalsEnabled: checked }))}
        />
      </label>
      <WuInput
        variant="outlined"
        type="number"
        disabled={disabled}
        value={String(rules.spotCheckPercent)}
        onChange={(e) => setRules((r) => ({ ...r, spotCheckPercent: Number(e.target.value) || 0 }))}
      />
      <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
        Call respondents back when a response is flagged
        <WuToggle
          checked={rules.callbackEnabled}
          disabled={disabled}
          onChange={(checked) => setRules((r) => ({ ...r, callbackEnabled: checked }))}
        />
      </label>
      <WuInput
        variant="outlined"
        disabled={disabled}
        value={rules.agencyName}
        placeholder="e.g. Acme Research"
        onChange={(e) => setRules((r) => ({ ...r, agencyName: e.target.value }))}
      />
    </div>
  );
}