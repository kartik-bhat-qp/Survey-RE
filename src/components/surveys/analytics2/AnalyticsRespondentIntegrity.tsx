'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { EmptyState } from '@/components/ui/EmptyState';
import { IntegrityOutcomeResponsesModal } from '@/components/surveys/analytics2/IntegrityOutcomeResponsesModal';
import {
  INTEGRITY_FLAG_COUNTS,
  INTEGRITY_FLAGS,
  INTEGRITY_OUTCOME_BARS,
  INTEGRITY_SUMMARY,
  RESPONDENT_INTEGRITY_RECORDS,
  formatCompletionTime,
  getIntegrityFlagLabel,
  getOutcomeDrilldown,
  type IntegrityFlagId,
  type IntegrityResponsesDrilldown,
  type IntegrityResponseStatus,
} from '@/data/mock-respondent-integrity';
import { formatNumber, formatSmartDate } from '@/data/mock-utils';
import hubStyles from './SurveyAnalyticsHub.module.css';
import styles from './AnalyticsRespondentIntegrity.module.css';

const WuTooltip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTooltip })),
  { ssr: false }
);

type IntegrityTab = 'overview' | 'respondents';
type FlagFilter = 'all' | 'none' | IntegrityFlagId;

const TABS: { id: IntegrityTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'respondents', label: 'Respondents' },
];

const FLAG_FILTERS: { value: FlagFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'none', label: 'No flags' },
  ...INTEGRITY_FLAGS.map((flag) => ({ value: flag.id, label: flag.label })),
];

function pct(value: number, total: number): string {
  return `${((value / total) * 100).toFixed(1)}%`;
}

export function AnalyticsRespondentIntegrity({
  onAction,
}: {
  onAction: (message: string) => void;
}) {
  const [tab, setTab] = useState<IntegrityTab>('overview');
  const [selectedFlags, setSelectedFlags] = useState<IntegrityFlagId[]>([]);
  const [includeUnflagged, setIncludeUnflagged] = useState(false);
  const [search, setSearch] = useState('');
  const [drilldown, setDrilldown] = useState<IntegrityResponsesDrilldown | null>(null);
  const [statusById, setStatusById] = useState<Record<string, IntegrityResponseStatus>>(() =>
    Object.fromEntries(RESPONDENT_INTEGRITY_RECORDS.map((row) => [row.responseId, row.status]))
  );

  const summary = INTEGRITY_SUMMARY;
  const maxFlag = Math.max(...INTEGRITY_FLAG_COUNTS.map((flag) => flag.count));
  const maxOutcome = Math.max(...INTEGRITY_OUTCOME_BARS.map((bar) => bar.count));

  const filteringByFlags = selectedFlags.length > 0 || includeUnflagged;
  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return RESPONDENT_INTEGRITY_RECORDS.filter((row) => {
      if (filteringByFlags) {
        const matchesFlag = selectedFlags.some((flag) => row.flags.includes(flag));
        const matchesClear = includeUnflagged && row.flags.length === 0;
        if (!matchesFlag && !matchesClear) return false;
      }
      if (!query) return true;
      return (
        row.responseId.toLowerCase().includes(query) ||
        (row.respondent ?? '').toLowerCase().includes(query)
      );
    });
  }, [filteringByFlags, includeUnflagged, search, selectedFlags]);

  const flaggedVisible = rows.filter(
    (row) => row.flags.length > 0 && statusById[row.responseId] === 'included'
  );

  function setStatus(responseId: string, status: IntegrityResponseStatus): void {
    setStatusById((prev) => ({ ...prev, [responseId]: status }));
    onAction(
      status === 'excluded'
        ? `${responseId} excluded from reports`
        : `${responseId} included in reports again`
    );
  }

  function excludeFlagged(): void {
    setStatusById((prev) => {
      const next = { ...prev };
      for (const row of flaggedVisible) next[row.responseId] = 'excluded';
      return next;
    });
    const count = flaggedVisible.length;
    onAction(
      `${count} flagged response${count === 1 ? '' : 's'} excluded from reports`
    );
  }

  function clearFilters(): void {
    setSelectedFlags([]);
    setIncludeUnflagged(false);
    setSearch('');
  }

  function toggleFlag(flagId: IntegrityFlagId): void {
    setSelectedFlags((current) =>
      current.includes(flagId) ? current.filter((id) => id !== flagId) : [...current, flagId]
    );
  }

  function showFlag(flagId: IntegrityFlagId): void {
    setSelectedFlags((current) => (current.includes(flagId) ? current : [...current, flagId]));
    setTab('respondents');
  }

  return (
    <div className={hubStyles.screen}>
      <div className={hubStyles.screenHeader}>
        <h1 className={hubStyles.title}>Respondent Integrity</h1>
        <span className={hubStyles.meta}>Last checked Nov 24, 2026 · 9:30 AM IST</span>
        <span className={hubStyles.headerSpacer} />
        <button
          type="button"
          className={hubStyles.ghostBtn}
          onClick={() => onAction('Integrity flags refreshed for 1,823 responses')}
        >
          <span className="wm-refresh" aria-hidden />
          Refresh
        </button>
        <button
          type="button"
          className={hubStyles.ghostBtn}
          onClick={() => onAction('Respondent integrity report exported to Download Center')}
        >
          <span className="wm-download" aria-hidden />
          Export
        </button>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Respondent Integrity">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' ? (
        <>
          <section className={hubStyles.card}>
              <div className={hubStyles.cardHeader}>
                <h2 className={hubStyles.cardTitle}>Integrity flags</h2>
                <span className={hubStyles.muted}>Click a flag to filter respondents</span>
              </div>
              <ul className={styles.flagList}>
                {INTEGRITY_FLAG_COUNTS.map((item) => {
                  const def = INTEGRITY_FLAGS.find((flag) => flag.id === item.id);
                  return (
                    <li key={item.id}>
                      <WuTooltip content={def?.description} position="top">
                        <button
                          type="button"
                          className={styles.flagRow}
                          onClick={() => showFlag(item.id)}
                          aria-label={`View ${def?.label}: ${item.count} responses`}
                        >
                          <span className={styles.flagLabel}>{def?.label}</span>
                          <span className={styles.flagTrack}>
                            <span
                              className={styles.flagFill}
                              style={{ width: `${(item.count / maxFlag) * 100}%` }}
                            />
                          </span>
                          <span className={styles.flagCount}>{item.count}</span>
                        </button>
                      </WuTooltip>
                    </li>
                  );
                })}
              </ul>
            </section>

          <section className={hubStyles.card}>
            <div className={hubStyles.cardHeader}>
              <h2 className={hubStyles.cardTitle}>Responses vs completes vs quality terminates</h2>
              <span className={hubStyles.muted}>
                Completes {pct(summary.totalCompletes, summary.totalResponses)} · Terminates{' '}
                {pct(summary.terminates, summary.totalResponses)} · Quality terminates{' '}
                {pct(summary.qualityTerminates, summary.totalResponses)}
              </span>
            </div>
            <div className={styles.chartBody}>
              <ul className={styles.hBarList} aria-label="Response outcome comparison">
                {INTEGRITY_OUTCOME_BARS.map((bar) => (
                  <li key={bar.id}>
                    <button
                      type="button"
                      className={styles.hBarRow}
                      onClick={() => setDrilldown(getOutcomeDrilldown(bar.id))}
                      aria-label={`View ${bar.label}: ${formatNumber(bar.count)} responses`}
                    >
                      <span className={styles.hBarLabel}>{bar.label}</span>
                      <div className={styles.hBarTrack}>
                        <div
                          className={styles.hBarFill}
                          style={{
                            width: `${Math.max(2, (bar.count / maxOutcome) * 100)}%`,
                            background: bar.color,
                          }}
                        />
                      </div>
                      <span className={styles.hBarValue}>{formatNumber(bar.count)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>

        </>
      ) : (
        <section className={hubStyles.card}>
          <div className={hubStyles.cardHeader}>
            <div className={styles.cardTitleGroup}>
              <h2 className={hubStyles.cardTitle}>Respondents</h2>
              <span className={hubStyles.muted}>
                {formatNumber(summary.analyzed)} responses analyzed
              </span>
            </div>
            <div className={hubStyles.toolbar}>
              <input
                type="search"
                className={hubStyles.input}
                style={{ height: '1.75rem', width: '13rem' }}
                placeholder="Search response ID or email"
                aria-label="Search respondents"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <button
                type="button"
                className={hubStyles.primaryBtn}
                disabled={flaggedVisible.length === 0}
                onClick={excludeFlagged}
              >
                Exclude flagged ({flaggedVisible.length})
              </button>
            </div>
          </div>
          <div className={styles.flagFilters} role="group" aria-label="Filter by flag">
            {FLAG_FILTERS.map((filter) => {
              const pressed =
                filter.value === 'all'
                  ? !filteringByFlags
                  : filter.value === 'none'
                    ? includeUnflagged
                    : selectedFlags.includes(filter.value);
              return (
                <button
                  key={filter.value}
                  type="button"
                  className={pressed ? styles.flagFilterOn : styles.flagFilter}
                  aria-pressed={pressed}
                  onClick={() => {
                    if (filter.value === 'all') {
                      setSelectedFlags([]);
                      setIncludeUnflagged(false);
                      return;
                    }
                    if (filter.value === 'none') {
                      setIncludeUnflagged((current) => !current);
                      return;
                    }
                    toggleFlag(filter.value);
                  }}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {rows.length === 0 ? (
            <EmptyState
              icon="wm-verified-user"
              title="No respondents match these filters"
              description="Try another flag, or clear the search."
              action={
                <button type="button" className={hubStyles.ghostBtn} onClick={clearFilters}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className={hubStyles.table}>
                <thead>
                  <tr>
                    <th scope="col">Response ID</th>
                    <th scope="col">Respondent</th>
                    <th scope="col">Flags</th>
                    <th scope="col" className={hubStyles.right}>
                      Time taken
                    </th>
                    <th scope="col">Country</th>
                    <th scope="col">Submitted</th>
                    <th scope="col">Status</th>
                    <th scope="col" className={hubStyles.right}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const status = statusById[row.responseId];
                    return (
                      <tr
                        key={row.responseId}
                        className={status === 'excluded' ? styles.rowExcluded : undefined}
                      >
                        <td>
                          <button
                            type="button"
                            className={hubStyles.linkBtn}
                            onClick={() => onAction(`Opening response ${row.responseId}`)}
                          >
                            {row.responseId}
                          </button>
                        </td>
                        <td>
                          <span className={styles.respondent} title={row.respondent}>
                            {row.respondent ?? <span className={hubStyles.muted}>Anonymous</span>}
                          </span>
                          <span className={styles.collector}>{row.collector}</span>
                        </td>
                        <td>
                          {row.flags.length > 0 ? (
                            <span className={styles.flagChips}>
                              {row.flags.map((flag) => (
                                <button
                                  key={flag}
                                  type="button"
                                  className={styles.flagChip}
                                  onClick={() => toggleFlag(flag)}
                                >
                                  {getIntegrityFlagLabel(flag)}
                                </button>
                              ))}
                            </span>
                          ) : (
                            <span className={hubStyles.muted}>No flags</span>
                          )}
                        </td>
                        <td className={hubStyles.right}>
                          {formatCompletionTime(row.completionSeconds)}
                        </td>
                        <td>{row.country ?? <span className={hubStyles.muted}>Unknown</span>}</td>
                        <td>{formatSmartDate(row.submittedAt)}</td>
                        <td>
                          <span
                            className={
                              status === 'excluded'
                                ? `${styles.status} ${styles.statusExcluded}`
                                : styles.status
                            }
                          >
                            {status === 'excluded' ? 'Excluded' : 'Included'}
                          </span>
                        </td>
                        <td className={hubStyles.right}>
                          <button
                            type="button"
                            className={hubStyles.linkBtn}
                            onClick={() =>
                              setStatus(
                                row.responseId,
                                status === 'excluded' ? 'included' : 'excluded'
                              )
                            }
                          >
                            {status === 'excluded' ? 'Include' : 'Exclude'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className={styles.tableFooter}>
            Showing {rows.length} of {formatNumber(summary.analyzed)} responses
          </div>
        </section>
      )}

      <IntegrityOutcomeResponsesModal
        drilldown={drilldown}
        onClose={() => setDrilldown(null)}
        onOpenResponse={(responseId) => onAction(`Opening response ${responseId}`)}
      />
    </div>
  );
}
