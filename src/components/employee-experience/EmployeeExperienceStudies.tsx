'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import {
  EMPLOYEE_EXPERIENCE_WORKFORCE,
  EMPLOYEE_STUDIES,
  EMPLOYEE_STUDY_FOLDERS,
  EMPLOYEE_STUDY_STATUSES,
  NEW_STUDY_TYPES,
  type EmployeeStudy,
  type EmployeeStudyStatus,
} from '@/data/mock-employee-experience';
import styles from './EmployeeExperienceStudies.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);
const WuMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenu })),
  { ssr: false }
);
const WuMenuItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenuItem })),
  { ssr: false }
);

type SortKey = 'id' | 'name' | 'type' | 'createdAt' | 'responses' | 'deployments' | 'status';

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Study name' },
  { key: 'type', label: 'Type' },
  { key: 'createdAt', label: 'Created' },
  { key: 'responses', label: 'Responses' },
  { key: 'deployments', label: 'Deployments' },
  { key: 'status', label: 'Status' },
];

function formatStudyDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  })
    .format(new Date(`${value}T00:00:00`))
    .replace(',', '');
}

export function EmployeeExperienceStudies() {
  const { showToast } = useWuShowToast();
  const [folderId, setFolderId] = useState('pdm');
  const [studies, setStudies] = useState<EmployeeStudy[]>(EMPLOYEE_STUDIES);
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const folder = EMPLOYEE_STUDY_FOLDERS.find((item) => item.id === folderId);

  const visibleStudies = useMemo(() => {
    const rows = studies.filter((study) => study.folderId === folderId);
    const direction = sortDirection === 'asc' ? 1 : -1;
    return [...rows].sort((left, right) => {
      const leftValue = left[sortKey];
      const rightValue = right[sortKey];
      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        return (leftValue - rightValue) * direction;
      }
      return String(leftValue).localeCompare(String(rightValue)) * direction;
    });
  }, [folderId, sortDirection, sortKey, studies]);

  function toggleSort(key: SortKey): void {
    if (sortKey === key) {
      setSortDirection((current) => (current === 'asc' ? 'desc' : 'asc'));
      return;
    }
    setSortKey(key);
    setSortDirection('asc');
  }

  function updateStatus(studyId: number, status: EmployeeStudyStatus): void {
    setStudies((current) =>
      current.map((study) => (study.id === studyId ? { ...study, status } : study))
    );
    showToast({ message: `Status set to ${status}`, variant: 'success' });
  }

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarStart}>
          <WuMenu
            Trigger={
              <button type="button" className={styles.folderTrigger}>
                <span>{folder?.label ?? 'PDM'}</span>
                <span className="wm-arrow-drop-down" aria-hidden />
              </button>
            }
          >
            {EMPLOYEE_STUDY_FOLDERS.map((item) => (
              <WuMenuItem key={item.id} onSelect={() => setFolderId(item.id)}>
                {item.label}
              </WuMenuItem>
            ))}
          </WuMenu>
          <button
            type="button"
            className={styles.workforce}
            onClick={() =>
              showToast({ message: `Opening ${EMPLOYEE_EXPERIENCE_WORKFORCE}`, variant: 'info' })
            }
          >
            <span className="wm-person" aria-hidden />
            {EMPLOYEE_EXPERIENCE_WORKFORCE}
          </button>
        </div>
        <div className={styles.toolbarEnd}>
          <button
            type="button"
            className={styles.share}
            onClick={() => showToast({ message: 'Folder sharing opened', variant: 'success' })}
          >
            <span className="wm-share" aria-hidden />
            Share Folder
          </button>
          <WuButton
            size="sm"
            variant="secondary"
            Icon={<span className="wm-edit" aria-hidden />}
            onClick={() => showToast({ message: 'Choose an existing survey', variant: 'info' })}
          >
            Use Existing Survey
          </WuButton>
          <WuMenu
            align="end"
            Trigger={
              <WuButton size="sm" Icon={<span className="wm-add" aria-hidden />}>
                New study
                <span className={`wm-arrow-drop-down ${styles.newStudyCaret}`} aria-hidden />
              </WuButton>
            }
          >
            {NEW_STUDY_TYPES.map((type) => (
              <WuMenuItem
                key={type}
                onSelect={() => showToast({ message: `Creating ${type} study`, variant: 'success' })}
              >
                {type}
              </WuMenuItem>
            ))}
          </WuMenu>
        </div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {COLUMNS.map((column) => {
                const active = sortKey === column.key;
                return (
                  <th key={column.key} aria-sort={active ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button type="button" className={styles.sortButton} onClick={() => toggleSort(column.key)}>
                      {column.label}
                      <span
                        className={
                          active
                            ? sortDirection === 'asc'
                              ? 'wm-arrow-drop-up'
                              : 'wm-arrow-drop-down'
                            : 'wm-unfold-more'
                        }
                        aria-hidden
                      />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleStudies.length === 0 ? (
              <tr>
                <td className={styles.empty} colSpan={COLUMNS.length}>
                  No studies in this folder yet.
                </td>
              </tr>
            ) : (
              visibleStudies.map((study) => (
                <tr key={study.id}>
                  <td>{study.id}</td>
                  <td>
                    <button
                      type="button"
                      className={styles.studyLink}
                      onClick={() => showToast({ message: `Opening ${study.name}`, variant: 'info' })}
                    >
                      {study.name}
                    </button>
                  </td>
                  <td>
                    <span className={styles.type}>
                      <span className="wm-groups" aria-hidden />
                      {study.type}
                    </span>
                  </td>
                  <td>{formatStudyDate(study.createdAt)}</td>
                  <td>{study.responses.toLocaleString('en-US')}</td>
                  <td>{study.deployments}</td>
                  <td>
                    <select
                      className={styles.status}
                      aria-label={`Status for ${study.name}`}
                      value={study.status}
                      onChange={(event) =>
                        updateStatus(study.id, event.target.value as EmployeeStudyStatus)
                      }
                    >
                      {EMPLOYEE_STUDY_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        className={styles.tutorial}
        onClick={() => showToast({ message: 'Opening tutorial video', variant: 'info' })}
      >
        <span className="wm-play-circle" aria-hidden />
        Tutorial video
      </button>
    </div>
  );
}
