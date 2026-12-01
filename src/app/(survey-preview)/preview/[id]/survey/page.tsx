'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { OpiniumSurveyPreview } from '@/components/surveys/OpiniumSurveyPreview';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  readSurveyFullPreviewSession,
  surveyFullPreviewStorageKey,
  type SurveyFullPreviewSession,
} from '@/data/survey-full-preview-session';
import styles from '../SurveyQuestionPreviewPage.module.css';

export default function SurveyFullPreviewPage() {
  const params = useParams();
  const surveyId = Number(params.id);
  const [session, setSession] = useState<SurveyFullPreviewSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(surveyId)) {
      setReady(true);
      return;
    }

    function load(): void {
      setSession(readSurveyFullPreviewSession(surveyId));
      setReady(true);
    }

    load();

    function onStorage(event: StorageEvent): void {
      if (event.key === surveyFullPreviewStorageKey(surveyId)) {
        load();
      }
    }

    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', load);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', load);
    };
  }, [surveyId]);

  if (!ready) return null;

  if (!session) {
    return (
      <div className={styles.emptyWrap}>
        <EmptyState
          icon="wm-visibility"
          title="No preview available"
          description="Open preview from the survey editor."
        />
      </div>
    );
  }

  return <OpiniumSurveyPreview session={session} />;
}
