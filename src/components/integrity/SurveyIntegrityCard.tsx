'use client';

import { usePersistedState } from '@/hooks/usePersistedState';
import { surveyIntegritySourceKey, type IntegritySource } from '@/data/mock-custom-integrity';
import { CustomIntegritySettings } from './CustomIntegritySettings';
import { SurveyIntegrityEditor } from './SurveyIntegrityEditor';
import styles from './SurveyIntegrityCard.module.css';

export function SurveyIntegrityCard({
  surveyId,
  surveyName,
}: {
  surveyId: number;
  surveyName: string;
}) {
  const [source, setSource] = usePersistedState<IntegritySource>(
    surveyIntegritySourceKey(surveyId),
    'respondent-integrity',
  );

  return (
    <section className={styles.card} aria-label="Respondent integrity">
      <h2>Respondent integrity</h2>
      <div className={styles.sources} role="radiogroup" aria-label="Integrity option">
        <button
          type="button"
          role="radio"
          aria-checked={source === 'respondent-integrity'}
          className={source === 'respondent-integrity' ? styles.sourceOn : styles.source}
          onClick={() => setSource('respondent-integrity')}
        >
          <strong>Respondent integrity</strong>
          <span>Use QuestionPro checks on this survey.</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={source === 'custom'}
          className={source === 'custom' ? styles.sourceOn : styles.source}
          onClick={() => setSource('custom')}
        >
          <strong>Custom</strong>
          <span>Use your own security platform account.</span>
        </button>
      </div>
      {source === 'custom' ? (
        <CustomIntegritySettings surveyId={surveyId} surveyName={surveyName} />
      ) : (
        <SurveyIntegrityEditor embedded surveyId={surveyId} surveyName={surveyName} />
      )}
    </section>
  );
}
