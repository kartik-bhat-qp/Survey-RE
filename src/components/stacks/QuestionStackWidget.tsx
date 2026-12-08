'use client';

import { useState } from 'react';
import { useQuestionStacks } from '@/hooks/useQuestionStacks';
import { filterStackResponses, resolveStackSource } from '@/data/question-stack-source';
import { effectiveStackScoring, poolMetricGroup, scoreStackGroup, STACK_SCORING, stackScoringOptions, validateMetricGroup, type MetricGroup, type QuestionStackWidgetConfig, type StackResponse, type StackScoring } from '@/data/question-stacks';
import { appliedDataSlicers, type DataSlicer } from '@/data/mock-data-slicers';
import type { DashboardActiveFilter } from '@/data/mock-dashboard-filters';
import styles from './Stacks.module.css';

const number = (value: number | null) => value === null ? '—' : value.toFixed(2);
const scoreColors = ['#b54354', '#98a2b3', '#176fbc'];
type GroupStats = ReturnType<typeof poolMetricGroup>;

function StackTrend({ group, rows, scoring }: { group: MetricGroup; rows: StackResponse[]; scoring: StackScoring }) {
  const intervals = new Map<string, StackResponse[]>();
  for (const row of rows) {
    const week = `${row.date.slice(0, 7)}-${String(1 + Math.floor((Number(row.date.slice(8)) - 1) / 7) * 7).padStart(2, '0')}`;
    const interval = intervals.get(week) ?? [];
    interval.push(row);
    intervals.set(week, interval);
  }
  const points = [...intervals].sort(([a], [b]) => a.localeCompare(b)).flatMap(([date, responses]) => {
    const value = scoreStackGroup(group, poolMetricGroup(group, responses), scoring).value;
    return value === null ? [] : [{ date, value }];
  });
  const [min, max] = scoring === 'mean' ? [Math.min(...group.scores), Math.max(...group.scores)] : [scoring === 'csat' ? 0 : -100, 100];
  const coords = points.map((point, index) => [18 + 284 * index / Math.max(1, points.length - 1), 106 - 86 * (point.value - min) / (max - min || 1)]);
  return <>
    <svg className={styles.trendPlot} viewBox="0 0 320 120" role="img" aria-label={`${STACK_SCORING[scoring]} by response period`}>
      <path d="M 18 20 V 106 H 302" stroke="#ccd6e2" fill="none" />
      <polyline points={coords.map(point => point.join(',')).join(' ')} fill="none" stroke="#176fbc" strokeWidth="3" />
      {coords.map(([x, y], index) => <circle key={points[index].date} cx={x} cy={y} r="4" fill="#176fbc"><title>{points[index].date}: {number(points[index].value)}</title></circle>)}
    </svg>
    <div className={styles.trendDates}><span>{points[0]?.date}</span><span>{points.length > 1 ? points.at(-1)?.date : ''}</span></div>
  </>;
}

function StackHeatmap({ config, group, stats }: { config: QuestionStackWidgetConfig; group: MetricGroup; stats: GroupStats }) {
  const mode = config.chart === 'advanced-heatmap' ? config.heatmapMode ?? 'distribution' : 'distribution';
  const top = stats.counts.reduce((sum, count, index) => group.scores[index] === Math.max(...group.scores) ? sum + count : sum, 0);
  const min = Math.min(...group.scores), max = Math.max(...group.scores);
  const cells = mode === 'mean' ? [{ label: 'Mean', value: number(stats.mean), fill: ((stats.mean ?? min) - min) / (max - min || 1) }]
    : mode === 'top-box' ? [{ label: 'Top box', value: `${(100 * top / stats.n).toFixed(1)}%`, fill: top / stats.n }]
    : group.labels.map((label, index) => ({ label, value: `${(100 * stats.counts[index] / stats.n).toFixed(1)}%`, fill: stats.counts[index] / stats.n }));
  return <div className={styles.heatmapScroll}><table className={styles.table}>
    <thead><tr>{cells.map(cell => <th key={cell.label}>{cell.label}</th>)}</tr></thead>
    <tbody><tr>{cells.map(cell => <td key={cell.label} style={{ background: `rgba(30,136,229,${0.08 + 0.35 * cell.fill})` }}>{cell.value}</td>)}</tr></tbody>
  </table></div>;
}

function MetricChart({ config, group, rows, stats }: { config: QuestionStackWidgetConfig; group: MetricGroup; rows: StackResponse[]; stats: GroupStats }) {
  if (!stats.n) return <p>No answers match the current filters.</p>;
  const scoring = effectiveStackScoring(config.chart, config.scoring);
  const score = scoreStackGroup(group, stats, scoring);
  if (config.chart === 'heat-map' || config.chart === 'advanced-heatmap') return <StackHeatmap config={config} group={group} stats={stats} />;
  if (config.chart === 'scoring-trend') return <StackTrend group={group} rows={rows} scoring={scoring} />;
  if (config.chart === 'gauge' || config.chart === 'semi-circle') {
    const [min, max] = scoring === 'mean' ? [Math.min(...group.scores), Math.max(...group.scores)] : [scoring === 'csat' ? 0 : -100, 100];
    const percent = 100 * ((score.value ?? min) - min) / (max - min || 1);
    return <div className={styles.scoreGauge}><svg viewBox="0 0 240 140" width="240" height="140" role="img" aria-label={`${STACK_SCORING[scoring]} ${number(score.value)}`}>
      <path d="M 20 115 A 100 100 0 0 1 220 115" fill="none" stroke="#e7edf4" strokeWidth="18" />
      <path d="M 20 115 A 100 100 0 0 1 220 115" fill="none" stroke="#176fbc" strokeWidth="18" pathLength="100" strokeDasharray={`${percent} 100`} />
      <text x="120" y="95" textAnchor="middle" fontSize="28" fill="#253449">{number(score.value)}</text>
      <text x="18" y="138" fontSize="13">{min}</text><text x="213" y="138" fontSize="13">{max}</text>
    </svg></div>;
  }
  if (config.chart === 'scoring-donut' || config.chart === 'benchmark') {
    const negative = 100 * score.negative / stats.n, neutral = 100 * score.neutral / stats.n;
    const segments = [score.negative, score.neutral, score.positive];
    const label = `${STACK_SCORING[scoring]} ${number(score.value)}`;
    return <div className={styles.scoreGauge}>
      {config.chart === 'scoring-donut' ? <div className={styles.scoreDonut} style={{ background: `conic-gradient(${scoreColors[0]} ${negative}%, ${scoreColors[1]} 0 ${negative + neutral}%, ${scoreColors[2]} 0)` }} role="img" aria-label={label}><strong>{number(score.value)}</strong></div>
        : <><h4>{label}</h4><div className={styles.benchmarkBand} aria-label={label}>{segments.map((segment, index) => <span key={index} style={{ width: `${100 * segment / stats.n}%`, background: scoreColors[index] }} />)}</div></>}
      <div className={styles.scoreLegend}>{segments.map((segment, index) => <span key={index} style={{ borderColor: scoreColors[index] }}>{['Negative', 'Neutral', 'Positive'][index]} {Math.round(100 * segment / stats.n)}%</span>)}</div>
    </div>;
  }
  if (config.chart === 'bar') return <>{group.labels.map((label, index) => <div className={styles.bars} key={label}><span>{label}</span><div className={styles.bar} style={{ width: `${100 * stats.counts[index] / stats.n}%` }} /><span>{stats.counts[index]} ({(100 * stats.counts[index] / stats.n).toFixed(1)}%)</span></div>)}</>;
  return <table className={styles.table}><tbody>{[['Variance', number(stats.variance)], ['Standard deviation', number(stats.sd)], ['Standard error', number(stats.se)], ['95% confidence interval', stats.ci ? stats.ci.map(number).join(' – ') : '—']].map(([label, value]) => <tr key={label}><th>{label}</th><td>{value}</td></tr>)}</tbody></table>;
}

export function QuestionStackWidget({ config, dashboardFilter, dataSlicers = [] }: {
  config: QuestionStackWidgetConfig;
  dashboardFilter?: DashboardActiveFilter;
  dataSlicers?: DataSlicer[];
}) {
  const { stacks, ready, error } = useQuestionStacks();
  const [segment, setSegment] = useState('');
  const stack = stacks.find(item => item.id === config.stackId);
  if (!ready) return <div className={styles.widget}>Loading metric groups…</div>;
  if (error || !stack) return <div className={styles.widget} role="alert">{error || 'This Question Stack is unavailable.'}</div>;
  const source = resolveStackSource(stack);
  if (!source.available) return <div className={styles.widget} role="alert">This Question Stack’s source is unavailable. Review its mappings in Stacks.</div>;
  const filtered = filterStackResponses(stack, source.questions, source.rows(), dashboardFilter);
  if (!filtered) return <div className={styles.widget} role="alert">The selected dashboard criterion is unavailable for this Question Stack.</div>;
  const slices = appliedDataSlicers(dataSlicers).filter(item => item.stackCriterion?.questionId.startsWith(`question-stack:${stack.id}:`));
  const slice = slices.find(item => String(item.id) === segment);
  const rows = slice ? filterStackResponses(stack, source.questions, filtered, { ...slice.stackCriterion!, hasCriteria: true, responseStatus: 'all', dateRange: '' }) : filtered;
  if (!rows) return <div className={styles.widget} role="alert">The data slicer’s source field is unavailable.</div>;
  const scoring = effectiveStackScoring(config.chart, config.scoring);
  return <div className={styles.widget}>
    <p className={styles.hint}>Question Stack · {stack.name}</p>
    {slices.length > 0 && <label className={styles.segmentControl}>Data slicer <select value={slice ? segment : ''} onChange={event => setSegment(event.target.value)}><option value="">Overall</option>{slices.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    {config.groupIds.map(id => {
      const group = stack.groups.find(item => item.id === id);
      if (!group) return <p key={id} role="alert">Metric group unavailable. Update this widget’s source.</p>;
      const issue = validateMetricGroup(group, source.questions, stack.surveyId);
      if (issue) return <p key={id} role="alert">{group.name}: {issue}</p>;
      const stats = poolMetricGroup(group, rows);
      return <section className={styles.metricSection} key={id}>
        <strong>{group.name}</strong>
        {stackScoringOptions(config.chart).length > 0 && <p className={styles.hint}>{STACK_SCORING[scoring]} · {number(scoreStackGroup(group, stats, scoring).value)}</p>}
        <div className={styles.stats}><span><strong>{stats.n}</strong>Pooled answers (N)</span><span><strong>{stats.respondents}</strong>Unique respondents</span><span><strong>{number(stats.mean)}</strong>Pooled mean</span><span><strong>{number(stats.respondents ? stats.n / stats.respondents : null)}</strong>Answers per respondent</span></div>
        <MetricChart config={config} group={group} rows={rows} stats={stats} />
      </section>;
    })}
  </div>;
}
