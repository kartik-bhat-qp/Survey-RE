'use client';

import { driverAnswerScore, driverScoreError, type DriverOptionScores, type DriverQuestionChoice } from '@/data/driver-scoring';
import styles from './DriverAnalysisWidget.module.css';

export function DriverOptionScoreFields({ questions, scores = {}, onChange }: {
  questions: DriverQuestionChoice[];
  scores?: DriverOptionScores;
  onChange: (scores: DriverOptionScores) => void;
}) {
  if (!questions.length) return null;
  return <section className={styles.optionScores}>
    <h4>Driver answer scores</h4>
    <p>Assign each answer its value on the driver’s scale. Diagnose and Predict use these scores.</p>
    {questions.map(question => {
      const { rowId, label, answers } = question.outcome;
      const error = driverScoreError(question, scores);
      return <details key={rowId}>
        <summary>{question.code} · {label}</summary>
        {answers.map(answer => <label key={answer.id}>
          <span>{answer.label}</span>
          <input type="number" step="any" aria-label={`Score for ${answer.label} in ${label}`}
            value={driverAnswerScore(question, answer, scores) ?? ''}
            onChange={event => onChange({ ...scores, [rowId]: {
              ...scores[rowId], [answer.id]: Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : null,
            } })} />
        </label>)}
        {scores[rowId] && <button type="button" onClick={() => {
          const next = { ...scores };
          delete next[rowId];
          onChange(next);
        }}>Restore original scores</button>}
        {error && <p role="alert">{error}</p>}
      </details>;
    })}
  </section>;
}
