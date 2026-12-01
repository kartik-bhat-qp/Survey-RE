'use client';

import { useState } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { useWickUILib } from '@/components/ui/useWickUILib';
import {
  MOCK_SURVEY_VERSIONS,
  type SurveyVersion,
  type SurveyVersionChange,
} from '@/data/mock-survey-versions';
import styles from './SurveyVersionsModal.module.css';

interface SurveyVersionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPreview: (version: SurveyVersion) => void;
}

function actionClass(action: SurveyVersionChange['action']): string {
  if (action === 'Updated') return styles.actionUpdated;
  if (action === 'Deleted') return styles.actionDeleted;
  return styles.actionAdded;
}

export function SurveyVersionsModal({
  open,
  onOpenChange,
  onPreview,
}: SurveyVersionsModalProps) {
  const wick = useWickUILib();
  const { showToast } = useWuShowToast();
  const [selectedId, setSelectedId] = useState(MOCK_SURVEY_VERSIONS[0]?.id ?? '');
  const [summaries, setSummaries] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      MOCK_SURVEY_VERSIONS.filter((version) => version.aiSummary).map((version) => [
        version.id,
        version.aiSummary ?? '',
      ])
    )
  );
  const selected =
    MOCK_SURVEY_VERSIONS.find((version) => version.id === selectedId) ??
    MOCK_SURVEY_VERSIONS[0];

  if (!open || !wick || !selected) return null;

  const { WuModal, WuModalHeader, WuModalContent } = wick;

  return (
    <WuModal
      open
      onOpenChange={onOpenChange}
      size="lg"
      className={styles.modal}
      variant="action"
    >
      <WuModalHeader>
        <span className={styles.title}>
          Survey Versions
          <button
            type="button"
            className={styles.helpBtn}
            aria-label="About survey versions"
            title="View and restore earlier saved versions of this survey."
          >
            <span className="wm-help" aria-hidden />
          </button>
        </span>
      </WuModalHeader>
      <WuModalContent>
        <div className={styles.body}>
          <ul className={styles.list}>
            {MOCK_SURVEY_VERSIONS.map((version) => {
              const isSelected = version.id === selected.id;
              return (
                <li key={version.id}>
                  <button
                    type="button"
                    className={`${styles.versionBtn}${
                      isSelected ? ` ${styles.versionBtnSelected}` : ''
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(version.id)}
                  >
                    <span className={styles.avatar} aria-hidden>
                      {version.authorInitial}
                    </span>
                    <span className={styles.versionMeta}>
                      <span className={styles.savedAt}>{version.savedAt}</span>
                      {version.published && version.name ? (
                        <span className={styles.versionName}>{version.name}</span>
                      ) : null}
                      <span className={styles.author}>{version.author}</span>
                    </span>
                    {version.published ? (
                      <span className={styles.published}>Published</span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className={styles.detail}>
            <div className={styles.detailHeader}>
              <p className={styles.savedLabel}>
                Saved: <strong>{selected.savedAt}</strong>
              </p>
              <div className={styles.detailActions}>
                <button
                  type="button"
                  className={styles.previewLink}
                  onClick={() => onPreview(selected)}
                >
                  Preview
                </button>
                <button
                  type="button"
                  className={styles.restoreBtn}
                  onClick={() =>
                    showToast({
                      message: `Restored version from ${selected.savedAt}`,
                      variant: 'success',
                    })
                  }
                >
                  Restore Version
                </button>
              </div>
            </div>
            {selected.published && selected.name ? (
              <p className={styles.publishedName}>{selected.name}</p>
            ) : null}
            <div className={styles.summaryRow}>
              <span className={styles.authorIcon} tabIndex={0} aria-label={selected.author}>
                KB
                <span className={styles.authorTooltip} role="tooltip">
                  {selected.author}
                </span>
              </span>
              {selected.id in summaries ? (
                <label className={styles.aiSummary}>
                  <span className={styles.aiLabel}>Summary</span>
                  <textarea
                    className={styles.aiText}
                    value={summaries[selected.id]}
                    aria-label="Summary"
                    rows={3}
                    onChange={(event) =>
                      setSummaries((prev) => ({
                        ...prev,
                        [selected.id]: event.target.value,
                      }))
                    }
                  />
                </label>
              ) : null}
            </div>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>type</th>
                  <th>Resource</th>
                </tr>
              </thead>
              <tbody>
                {selected.changes.map((change) => (
                  <tr key={change.id}>
                    <td>
                      <span className={actionClass(change.action)}>{change.action}</span>
                    </td>
                    <td>{change.type}</td>
                    <td>{change.resource}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </WuModalContent>
    </WuModal>
  );
}
