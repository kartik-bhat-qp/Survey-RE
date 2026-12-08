'use client';

import { useId, useState } from 'react';
import dynamic from 'next/dynamic';
import { defaultKpiScoring, type KpiScoring, TEXT_AI_KPI_QUESTION_OPTIONS, TEXT_AI_KPI_METRICS, defaultTextAiKpiConfig, getTextAiKpiOptions, textAiKpiFormula, validateTextAiKpiConfig, type TextAiKpiConfig, type TextAiKpiId, type TextAiKpiMapping, type TextAiKpiMetric } from '@/data/mock-text-ai-kpi-by-theme';
import styles from './TextAiKpiSetupFields.module.css';

const WuSelect = dynamic(() => import('@npm-questionpro/wick-ui-lib').then(m => ({ default: m.WuSelect })), { ssr: false });
// Match the precision choices in BI's Scoring Trend widget.
const CES_CALCULATIONS: { value: NonNullable<KpiScoring['cesCalculation']>; label: string }[] = [
  { value: 'average', label: 'Average score' },
  { value: 'percent-easy', label: 'Percentage easy' },
  { value: 'net-easy', label: 'Percentage easy − percentage difficult' },
];
const PRECISION_OPTIONS = [0, 1, 2, 3, 4, 5].map(value => ({ value, label: `${value} (${value === 0 ? '1' : (1 / 10 ** value).toFixed(value)})` }));

const WuInput = dynamic(() => import('@npm-questionpro/wick-ui-lib').then(m => ({ default: m.WuInput })), { ssr: false });

export function TextAiKpiSetupFields({ value, onChange }: { value: TextAiKpiConfig; onChange: (value: TextAiKpiConfig) => void }) {
  const id = useId();
  const fieldLabel = 'KPI question';
  const options = TEXT_AI_KPI_QUESTION_OPTIONS;
  const update = (patch: Partial<TextAiKpiConfig>) => onChange({ ...value, ...patch });
  function changeScoring(questionId: TextAiKpiId, metric: TextAiKpiMetric) {
    const defaults = defaultTextAiKpiConfig(questionId, metric, value.cesCalculation ?? 'average');
    const oldDefaultName = value.questionId ? defaultTextAiKpiConfig(value.questionId, value.metric).name : '';
    update({ questionId, metric, name: value.name && value.name === oldDefaultName ? defaults.name : value.name, mappings: defaults.mappings });
  }
  const error = value.questionId ? validateTextAiKpiConfig(value) : null;
  return <div className={styles.fields}>
    <WuInput Label="KPI name" labelPosition="top" variant="outlined" value={value.name} placeholder="Enter KPI name" maxLength={60} aria-label="KPI name" onChange={(event: React.ChangeEvent<HTMLInputElement>) => update({ name: event.target.value })} />
    <div className={styles.field}><span id={`${id}-question`}>{fieldLabel}</span>
      <WuSelect aria-labelledby={`${id}-question`} variant="outlined" placeholder={`Select a ${fieldLabel.toLowerCase()}`} data={options} accessorKey={{ value: 'value', label: 'label' }} value={options.find(o => o.value === value.questionId) ?? null} onSelect={option => {
        if (option && !Array.isArray(option)) changeScoring((option as { value: TextAiKpiId }).value, value.metric);
      }} />
    </div>
    <KpiScoringFields value={value} answers={value.questionId ? getTextAiKpiOptions(value.questionId).map(score => ({ score, label: String(score) })) : []}
      answerHeading={value.sourceType === 'dataset' ? 'Variable value' : 'Response option'}
      defaultName={metric => value.questionId ? defaultTextAiKpiConfig(value.questionId, metric).name : ''}
      onChange={next => update(next)} />
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </div>;
}

export function KpiScoringFields({ value, answers, answerHeading = 'Response option', showFormula = true, defaultName, onChange }: {
  value: KpiScoring;
  answers: Array<{ score: number; label: string }>;
  answerHeading?: string;
  showFormula?: boolean;
  defaultName: (metric: TextAiKpiMetric) => string;
  onChange: (next: KpiScoring) => void;
}) {
  const id = useId();
  const update = (patch: Partial<KpiScoring>) => onChange({ ...value, ...patch });
  function resetMappings(metric: TextAiKpiMetric, cesCalculation: KpiScoring['cesCalculation']) {
    const name = value.name === defaultName(value.metric) ? defaultName(metric) : value.name;
    const defaults = defaultKpiScoring(answers.map(answer => answer.score), metric, name, cesCalculation);
    update({ name, metric, cesCalculation, mappings: defaults.mappings });
  }
  const numeric = value.metric === 'mean' || (value.metric === 'ces' && (value.cesCalculation ?? 'average') === 'average');
  const categories: { value: TextAiKpiMapping; label: string }[] = value.metric === 'nps'
    ? [{ value: 'detractor', label: 'Detractor' }, { value: 'passive', label: 'Passive' }, { value: 'promoter', label: 'Promoter' }]
    : value.metric === 'csat' ? [{ value: 'dissatisfied', label: 'Not satisfied' }, { value: 'satisfied', label: 'Satisfied' }]
    : [{ value: 'difficult', label: 'Difficult' }, { value: 'neutral', label: 'Neutral' }, { value: 'easy', label: 'Easy' }];
  const classifications = [...categories, { value: 'exclude' as const, label: 'Exclude' }];
  return <>
    <div className={styles.field}><span id={`${id}-metric`}>Metric type</span>
      <WuSelect aria-labelledby={`${id}-metric`} disabled={!answers.length} variant="outlined" data={TEXT_AI_KPI_METRICS} accessorKey={{ value: 'value', label: 'label' }} value={TEXT_AI_KPI_METRICS.find(m => m.value === value.metric)} onSelect={option => {
        if (answers.length && option && !Array.isArray(option)) {
          const metric = (option as { value: TextAiKpiMetric }).value;
          resetMappings(metric, value.cesCalculation);
        }
      }} />
    </div>
    {value.metric === 'ces' && <WuSelect Label="Calculation" aria-label="Calculation" labelPosition="top"
      data={CES_CALCULATIONS} accessorKey={{ value: 'value', label: 'label' }} variant="outlined"
      value={CES_CALCULATIONS.find(option => option.value === (value.cesCalculation ?? 'average'))}
      onSelect={option => {
        const choice = CES_CALCULATIONS.find(item => item.value === (option as { value?: string })?.value);
        if (choice) resetMappings('ces', choice.value);
      }} />}
    {answers.length > 0 && <>
      <div className={styles.mappingTitle}>Answer configuration</div>
      {showFormula && <p className={styles.formula}>{textAiKpiFormula(value)} Excluded answers are removed from the base.</p>}
      <table className={styles.mapping}><thead><tr><th>{answerHeading}</th><th>{numeric ? 'Score' : 'Classification'}</th></tr></thead><tbody>
        {answers.map(({ score: answer, label }) => <tr key={answer}><td>{label}</td><td>
          {numeric ? <div className={styles.meanRow}><input type="number" step="any" aria-label={`Score for ${label}`} disabled={value.mappings[answer] === 'exclude'} value={typeof value.mappings[answer] === 'number' && Number.isFinite(value.mappings[answer]) ? value.mappings[answer] : ''} onChange={event => update({ mappings: { ...value.mappings, [answer]: event.target.value === '' ? NaN : Number(event.target.value) } })} /><label><input type="checkbox" checked={value.mappings[answer] === 'exclude'} onChange={event => update({ mappings: { ...value.mappings, [answer]: event.target.checked ? 'exclude' : answer } })} />Exclude</label></div>
          : <WuSelect aria-label={`Classification for ${label}`} variant="outlined"
              data={classifications} accessorKey={{ value: 'value', label: 'label' }}
              value={classifications.find(option => option.value === value.mappings[answer])}
              onSelect={option => {
                const choice = classifications.find(item => item.value === (option as { value?: string })?.value);
                if (choice) update({ mappings: { ...value.mappings, [answer]: choice.value } });
              }} />}
        </td></tr>)}
      </tbody></table>
      <div className={styles.field}><span id={`${id}-precision`}>Decimal precision</span>
        <WuSelect aria-labelledby={`${id}-precision`} variant="outlined" data={PRECISION_OPTIONS} accessorKey={{ value: 'value', label: 'label' }} value={PRECISION_OPTIONS.find(option => option.value === value.precision)} onSelect={option => {
          if (option && !Array.isArray(option)) update({ precision: (option as { value: number }).value });
        }} />
      </div>
    </>}
  </>;
}

/** Retain incomplete edits without ever calculating a partially configured metric. */
export function TextAiKpiSettingsFields({ value, onChange }: { value: TextAiKpiConfig; onChange: (value: TextAiKpiConfig) => boolean }) {
  const [incomplete, setIncomplete] = useState<TextAiKpiConfig>();
  return <TextAiKpiSetupFields value={incomplete ?? value} onChange={next => {
    if (validateTextAiKpiConfig(next)) {
      setIncomplete(next);
      return;
    }
    onChange(next);
    setIncomplete(undefined);
  }} />;
}
