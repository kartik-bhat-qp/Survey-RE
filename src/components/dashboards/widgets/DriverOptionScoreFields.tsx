'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { driverAnswerScore, driverScoreError, type DriverOptionScores, type DriverQuestionChoice } from '@/data/driver-scoring';
import styles from './DriverAnalysisWidget.module.css';
import panel from './TimeSeriesDashboardCard.module.css';

export interface DriverWeightSettings {
  driverOptionScores?: DriverOptionScores;
  driverWeightName?: string;
  reversedDriverIds?: string[];
}

export function DriverOptionScoreFields({ questions, settings, onChange }: {
  questions: DriverQuestionChoice[];
  settings: DriverWeightSettings;
  onChange: (settings: DriverWeightSettings) => void;
}) {
  const [draft, setDraft] = useState<DriverWeightSettings | null>(null);
  const [active, setActive] = useState('');
  const question = questions.find(q => q.outcome.rowId === active) ?? questions[0];
  if (!question) return null;
  const { rowId, answers, label } = question.outcome;
  const configured = Boolean(settings.driverWeightName || Object.keys(settings.driverOptionScores ?? {}).length);
  const scores = draft?.driverOptionScores ?? {};
  const reversed = draft?.reversedDriverIds ?? [];
  const invalid = questions.find(q => driverScoreError(q, scores));
  const start = () => {
    setActive(questions[0].outcome.rowId);
    setDraft({ driverWeightName: settings.driverWeightName || 'Driver scores', driverOptionScores: settings.driverOptionScores ?? {}, reversedDriverIds: settings.reversedDriverIds ?? [] });
  };
  return <section className={styles.optionScores}>
    <h4>Driver answer weights</h4>
    {configured ? <div className={styles.weightActions}>
      <span>{settings.driverWeightName || 'Driver scores'}</span>
      <button type="button" onClick={start} aria-label="Edit driver weights"><i className="wm-edit" /></button>
      <button type="button" aria-label="Remove custom weights" onClick={() => onChange({ driverWeightName: undefined, driverOptionScores: undefined, reversedDriverIds: undefined })}><i className="wm-delete" /></button>
    </div> : <button type="button" onClick={start}>Add custom weights</button>}
    <Dialog.Root open={draft !== null} onOpenChange={open => { if (!open) setDraft(null); }}>
      {draft && <Dialog.Portal><Dialog.Overlay className={panel.segmentOverlay} /><Dialog.Content className={`${panel.segmentModal} ${styles.weightModal}`} aria-describedby={undefined}>
        <Dialog.Title>{configured ? 'Edit driver weights' : 'Add custom weights'}</Dialog.Title>
        <label>Metric name<input value={draft.driverWeightName ?? ''} onChange={e => setDraft({ ...draft, driverWeightName: e.target.value })} /></label>
        <div role="tablist" aria-label="Driver questions" className={styles.weightTabs}>{questions.map((q,index) => <button key={q.outcome.rowId} role="tab" type="button"
          id={`driver-weight-tab-${index}`} aria-controls="driver-weight-panel" aria-selected={q.outcome.rowId === rowId}
          tabIndex={q.outcome.rowId === rowId ? 0 : -1} title={q.outcome.label} onClick={() => setActive(q.outcome.rowId)}
          onKeyDown={e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + questions.length) % questions.length;
            setActive(questions[next].outcome.rowId);
            document.getElementById(`driver-weight-tab-${next}`)?.focus();
          }}>{q.code} · {q.outcome.label}</button>)}</div>
        <div role="tabpanel" id="driver-weight-panel" aria-labelledby={`driver-weight-tab-${questions.indexOf(question)}`}>
          <strong>{question.code} · {label}</strong>
          <table><thead><tr><th>Answer</th><th>Weight</th></tr></thead><tbody>
            {answers.map(answer => <tr key={answer.id}><td>{answer.label}</td><td><input type="number" step="any" aria-label={`Weight for ${answer.label}`}
              value={driverAnswerScore(question, answer, scores) ?? ''} onChange={e => setDraft({ ...draft, driverOptionScores: { ...scores, [rowId]: { ...scores[rowId], [answer.id]: Number.isFinite(e.target.valueAsNumber) ? e.target.valueAsNumber : null } } })} /></td></tr>)}
          </tbody></table>
          <label><input type="checkbox" checked={reversed.includes(rowId)} onChange={e => setDraft({ ...draft, reversedDriverIds: e.target.checked ? [...reversed, rowId] : reversed.filter(id => id !== rowId) })} /> Reverse weights for this question</label>
        </div>
        {invalid && <p role="alert">{invalid.code} · {invalid.outcome.label} — {driverScoreError(invalid, scores)}</p>}
        <footer><button type="button" onClick={() => setDraft(null)}>Cancel</button><button type="button" disabled={!!invalid || !draft.driverWeightName?.trim()}
          onClick={() => { onChange({ ...draft, driverWeightName: draft.driverWeightName?.trim() }); setDraft(null); }}>Apply</button></footer>
      </Dialog.Content></Dialog.Portal>}
    </Dialog.Root>
  </section>;
}
