'use client';

import { useState } from 'react';
import { createPrototypeId } from '@/lib/prototype-id.mjs';
import { resolveStackSource } from '@/data/question-stack-source';
import { effectiveStackScoring, STACK_CHARTS, STACK_SCORING, stackScoringOptions, validateMetricGroup, type QuestionStack, type StackChart, type StackHeatmapMode, type StackScoring } from '@/data/question-stacks';
import type { AiWidgetConfig } from '@/data/mock-ai-widgets';
import { StackButton, StackInput, StackSelect } from './StackControls';
import { QuestionStackWidget } from './QuestionStackWidget';
import styles from './Stacks.module.css';

export const STACK_HEATMAP_MODES: { value: StackHeatmapMode; label: string }[] = [
  { value: 'distribution', label: 'Answer distribution' },
  { value: 'mean', label: 'Mean' },
  { value: 'top-box', label: 'Top-box percentage' },
];

export function StackWidgetSetup({ stack, advanced = false, fixedChart, onBack, onSave }: {
  stack: QuestionStack;
  advanced?: boolean;
  fixedChart?: 'heat-map' | 'advanced-heatmap';
  onBack: () => void;
  onSave: (widget: AiWidgetConfig) => void;
}) {
  const [groupIds, setGroupIds] = useState<string[]>([]);
  const [chart, setChart] = useState<StackChart>(fixedChart ?? (advanced ? 'heat-map' : 'bar'));
  const [scoring, setScoring] = useState<StackScoring>();
  const [heatmapMode, setHeatmapMode] = useState<StackHeatmapMode>('distribution');
  const [step, setStep] = useState<'groups' | 'chart'>('groups');
  const [name, setName] = useState('');
  const source = resolveStackSource(stack);
  const config = { stackId: stack.id, groupIds, chart, scoring: effectiveStackScoring(chart, scoring), heatmapMode };
  const selected = stack.groups.filter(group => groupIds.includes(group.id));
  const selectedValid = source.available && selected.length > 0 && selected.every(group => !validateMetricGroup(group, source.questions, stack.surveyId));
  const scoreOptions = stackScoringOptions(chart);
  const chartChoices = STACK_CHARTS.filter(item => advanced || (item.id !== 'heat-map' && item.id !== 'advanced-heatmap'));

  function toggle(id: string) {
    setGroupIds(ids => ids.includes(id) ? ids.filter(value => value !== id) : advanced ? [...ids, id] : [id]);
  }

  function next() {
    if (step === 'groups') {
      setName(selected.map(group => group.name).join(' / '));
      setStep('chart');
    } else {
      onSave({ id: `question-stack-widget-${createPrototypeId()}`, type: chart, title: name.trim(), questionStack: config });
    }
  }

  return <div className={styles.setup}>
    <div className={`${styles.form} ${styles.setupBody}`}>
      <div><strong>{stack.name}</strong><p className={styles.hint}>{stack.surveyName} · Question Stack</p></div>
      {step === 'groups' ? <>
        <h3>Select metric {advanced ? 'groups' : 'group'}</h3>
        {!source.available && <p role="alert">The source is unavailable. Repair the Question Stack in Stacks.</p>}
        <table className={styles.table}>
          <thead><tr><th>Select</th><th>Metric group</th><th>Questions</th><th>Answers</th></tr></thead>
          <tbody>{stack.groups.map(group => {
            const error = validateMetricGroup(group, source.questions, stack.surveyId);
            return <tr key={group.id}>
              <td><input type={advanced ? 'checkbox' : 'radio'} name="stack-group" aria-label={`Select ${group.name}`} checked={groupIds.includes(group.id)} disabled={Boolean(error) || !source.available} onChange={() => toggle(group.id)} /></td>
              <td>{group.name}{error && <p role="alert">Repair this group’s questions or answer mappings in Stacks.</p>}</td>
              <td>{group.questionIds.length}</td><td>{group.labels.length}</td>
            </tr>;
          })}</tbody>
        </table>
      </> : <>
        <label>Widget name<StackInput value={name} onChange={event => setName(event.target.value)} aria-label="Widget name" /></label>
        {fixedChart ? <h3>{STACK_CHARTS.find(item => item.id === fixedChart)?.name}</h3> : <div className={styles.chartChoices}>
          {chartChoices.map(item => <button key={item.id} aria-pressed={chart === item.id} onClick={() => setChart(item.id)}>{item.name}</button>)}
        </div>}
        {scoreOptions.length > 0 && <StackSelect label="Scoring model" value={config.scoring} options={scoreOptions.map(value => ({ value, label: STACK_SCORING[value] }))} onChange={value => setScoring(value as StackScoring)} />}
        {chart === 'advanced-heatmap' && <StackSelect label="Heatmap analysis" value={heatmapMode} options={STACK_HEATMAP_MODES} onChange={value => setHeatmapMode(value as StackHeatmapMode)} />}
        <div className={styles.widgetPreview}><QuestionStackWidget config={config} /></div>
      </>}
    </div>
    <div className={`${styles.actions} ${styles.setupFooter}`}>
      <StackButton variant="secondary" onClick={() => step === 'groups' ? onBack() : setStep('groups')}>Back</StackButton>
      <StackButton disabled={!selectedValid || (step === 'chart' && !name.trim())} onClick={next}>{step === 'groups' ? 'Select widget type' : 'Add widget'}</StackButton>
    </div>
  </div>;
}
