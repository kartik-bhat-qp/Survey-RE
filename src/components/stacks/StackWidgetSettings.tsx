'use client';

import { useState } from 'react';
import type { AiWidgetConfig } from '@/data/mock-ai-widgets';
import { effectiveStackScoring, STACK_SCORING, stackScoringOptions, type QuestionStackWidgetConfig, type StackHeatmapMode, type StackScoring } from '@/data/question-stacks';
import { StackButton, StackDialog, StackSelect } from './StackControls';
import { STACK_HEATMAP_MODES } from './StackWidgetSetup';
import styles from './Stacks.module.css';

export function StackWidgetSettings({ widget, config, onClose, onSave }: {
  widget: AiWidgetConfig; config: QuestionStackWidgetConfig; onClose: () => void; onSave: (widget: AiWidgetConfig) => void;
}) {
  const [scoring, setScoring] = useState(effectiveStackScoring(config.chart, config.scoring));
  const [mode, setMode] = useState(config.heatmapMode ?? 'distribution');
  const options = stackScoringOptions(config.chart);
  return <StackDialog title={`${widget.title} settings`} onClose={onClose} footer={<>
    <StackButton variant="secondary" onClick={onClose}>Cancel</StackButton>
    <StackButton onClick={() => onSave({ ...widget, questionStack: { ...config, scoring, heatmapMode: mode } })}>Save settings</StackButton>
  </>}>
    <div className={styles.form}>
      {options.length > 0 && <StackSelect label="Scoring model" value={scoring} options={options.map(value => ({ value, label: STACK_SCORING[value] }))} onChange={value => setScoring(value as StackScoring)} />}
      {config.chart === 'advanced-heatmap' && <StackSelect label="Heatmap analysis" value={mode} options={STACK_HEATMAP_MODES} onChange={value => setMode(value as StackHeatmapMode)} />}
      {options.length === 0 && config.chart !== 'advanced-heatmap' && <p>This widget uses the dashboard filters and saved Question Stack mappings.</p>}
    </div>
  </StackDialog>;
}
