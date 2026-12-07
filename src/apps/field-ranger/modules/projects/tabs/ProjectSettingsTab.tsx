'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { Card } from '@field-ranger/components/shared/Card';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import {
  delay,
  updateProjectAuditConfig,
  updateProjectQcReviewers,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { AuditConfig } from '@field-ranger/types/models';

import styles from './ProjectSettingsTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuToggle = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToggle })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);

export function ProjectSettingsTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const { agents, locations } = useMockStore();
  const { showToast } = useWuShowToast();
  const navigate = useNavigate();

  const [audit, setAudit] = useState<AuditConfig>({ ...project.auditConfig });
  const [qcReviewerIds, setQcReviewerIds] = useState<string[]>([...project.qcReviewerIds]);
  const [savingReviewers, setSavingReviewers] = useState(false);

  useEffect(() => {
    setAudit({ ...project.auditConfig });
    setQcReviewerIds([...project.qcReviewerIds]);
  }, [project]);

  const projectLocations = useMemo(
    () => locations.filter((l) => project.locationIds.includes(l.id) && !l.isArchived),
    [locations, project.locationIds],
  );

  const qcReviewerCandidates = useMemo(
    () => agents.filter((a) => a.roles.includes('QC_REVIEWER') && a.status === 'ACTIVE'),
    [agents],
  );

  const reviewerOptions = useMemo(
    () =>
      qcReviewerCandidates.map((a) => ({
        value: a.id,
        label: a.name,
      })),
    [qcReviewerCandidates],
  );

  const saveAudit = useCallback(
    (next: AuditConfig) => {
      setAudit(next);
      void delay(200).then(() => updateProjectAuditConfig(project.id, next));
    },
    [project.id],
  );

  const toggleAudit = (key: keyof AuditConfig, value: boolean) => {
    const next = { ...audit, [key]: value };
    if (key === 'enabled' && !value) {
      next.recordAudio = false;
      next.capturePicture = false;
      next.captureLocation = false;
    }
    saveAudit(next);
  };

  const saveReviewers = () => {
    setSavingReviewers(true);
    void delay(400).then(() => {
      updateProjectQcReviewers(project.id, qcReviewerIds);
      setSavingReviewers(false);
      showToast({ message: 'QC reviewers saved.', variant: 'success' });
    });
  };

  return (
    <div className={styles.stack}>
      <Card variant="wizard">
        <h3 className={styles.cardTitle}>Field audit and recording</h3>
        <p className={styles.cardNote}>
          Agents get the new settings on their next sync. Responses already collected keep what they
          captured.
        </p>
        <div className={styles.toggleRow}>
          <span>Audit mode</span>
          <WuToggle
            checked={audit.enabled}
            onChange={(checked) => toggleAudit('enabled', checked)}
          />
        </div>
        {audit.enabled ? (
          <>
            <div className={styles.toggleRow}>
              <span>Record audio</span>
              <WuToggle
                checked={audit.recordAudio}
                onChange={(checked) => saveAudit({ ...audit, recordAudio: checked })}
              />
            </div>
            <div className={styles.toggleRow}>
              <span>Capture Picture</span>
              <WuToggle
                checked={audit.capturePicture}
                onChange={(checked) => saveAudit({ ...audit, capturePicture: checked })}
              />
            </div>
            <div className={styles.toggleRow}>
              <span>Capture Location</span>
              <WuToggle
                checked={audit.captureLocation}
                onChange={(checked) => saveAudit({ ...audit, captureLocation: checked })}
              />
            </div>
          </>
        ) : null}
      </Card>

      <Card variant="wizard">
        <h3 className={styles.cardTitle}>Interview locations</h3>
        <p className={styles.cardNote}>
          Assign and move agents on the Locations tab. Outside-area checks live in AI Quality
          Control.
        </p>
        {projectLocations.length === 0 ? (
          <p className={styles.cardNote}>No locations linked to this project.</p>
        ) : (
          <div className={styles.locList}>
            {projectLocations.map((loc) => (
              <div key={loc.id} className={styles.locItem}>
                {loc.name} · {loc.radiusKm} km radius
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: 12 }}>
          <WuButton variant="link" onClick={() => navigate(`/projects/${project.id}/locations`)}>
            Open locations board
          </WuButton>
        </div>
      </Card>

      <Card variant="wizard">
        <h3 className={styles.cardTitle}>QC reviewers</h3>
        {reviewerOptions.length === 0 ? (
          <EmptyState
            title="Nobody has the QC reviewer role yet."
            description="Give it to someone on their profile in Agents."
          />
        ) : (
          <>
            <div className={styles.reviewerActions}>
              <div className={styles.reviewerPick}>
                <WuSelect
                  multiple
                  variant="outlined"
                  placeholder="Choose QC reviewers…"
                  data={reviewerOptions}
                  accessorKey={{ value: 'value', label: 'label' }}
                  value={reviewerOptions.filter((o) => qcReviewerIds.includes(o.value))}
                  onSelect={(selected) => {
                    const rows = Array.isArray(selected) ? selected : selected ? [selected] : [];
                    setQcReviewerIds(
                      rows.map((row) => (row as { value: string }).value),
                    );
                  }}
                />
              </div>
              <WuButton variant="primary" disabled={savingReviewers} onClick={saveReviewers}>
                {savingReviewers ? 'Saving...' : 'Save'}
              </WuButton>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}