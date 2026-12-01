'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { saveManualQcCallRecord } from '@field-ranger/data/mock-store';
import type { ManualQcCallOutcome, ReviewQueueItem } from '@field-ranger/types/models';

import styles from './ManualQcCallPanel.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
  { ssr: false },
);

type CallPhase = 'idle' | 'dialing' | 'connected' | 'ended';

const OUTCOMES: { value: ManualQcCallOutcome; label: string; hint: string }[] = [
  {
    value: 'REACHED_CONFIRMED',
    label: 'Reached & confirmed',
    hint: 'Respondent confirmed the interview',
  },
  {
    value: 'NO_ANSWER',
    label: 'No answer',
    hint: 'Rang out or went to voicemail',
  },
  {
    value: 'WRONG_NUMBER',
    label: 'Wrong number',
    hint: 'Number does not belong to this respondent',
  },
  {
    value: 'REFUSED',
    label: 'Refused',
    hint: 'Reached but would not verify',
  },
];

const SCRIPT_LINES = [
  'Confirm you are speaking with the named respondent.',
  'Ask whether a field interviewer completed a survey with them recently.',
  'Spot-check one answer from the response (ward, spend, or recommendation).',
];

function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function outcomeLabel(outcome: ManualQcCallOutcome): string {
  return OUTCOMES.find((o) => o.value === outcome)?.label ?? outcome;
}

interface ManualQcCallPanelProps {
  item: ReviewQueueItem;
}

export function ManualQcCallPanel({ item }: ManualQcCallPanelProps) {
  const { showToast } = useWuShowToast();
  const [phase, setPhase] = useState<CallPhase>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [outcome, setOutcome] = useState<ManualQcCallOutcome | null>(
    item.callRecord?.outcome ?? null,
  );
  const [note, setNote] = useState(item.callRecord?.note ?? '');
  const dialTimerRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    setPhase('idle');
    setElapsed(0);
    setOutcome(item.callRecord?.outcome ?? null);
    setNote(item.callRecord?.note ?? '');
    return () => {
      if (dialTimerRef.current) window.clearTimeout(dialTimerRef.current);
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
  }, [item.id, item.callRecord]);

  function clearTimers(): void {
    if (dialTimerRef.current) {
      window.clearTimeout(dialTimerRef.current);
      dialTimerRef.current = null;
    }
    if (tickRef.current) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }

  function startCall(): void {
    if (!item.respondentPhone) {
      showToast({
        message: 'No phone number on this response. Add contacts before calling.',
        variant: 'error',
      });
      return;
    }
    clearTimers();
    setPhase('dialing');
    setElapsed(0);
    // Prototype: simulates browser → Twilio Voice. Production uses Device + TwiML App.
    dialTimerRef.current = window.setTimeout(() => {
      setPhase('connected');
      tickRef.current = window.setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }, 1600);
  }

  function endCall(): void {
    clearTimers();
    setPhase('ended');
    showToast({ message: 'Call ended. Log the outcome below.', variant: 'info' });
  }

  function saveOutcome(): void {
    if (!outcome) {
      showToast({ message: 'Select a call outcome.', variant: 'error' });
      return;
    }
    const durationSeconds =
      phase === 'ended' || phase === 'connected'
        ? elapsed
        : (item.callRecord?.durationSeconds ?? elapsed);
    saveManualQcCallRecord(item.id, {
      outcome,
      note: note.trim() || null,
      calledAt: new Date().toISOString(),
      durationSeconds: Math.max(durationSeconds, 1),
    });
    setPhase('idle');
    showToast({ message: 'Call result saved to this response.', variant: 'success' });
  }

  const phone = item.respondentPhone ?? null;
  const canCall = Boolean(phone);

  return (
    <div className={styles.panel}>
      <div className={styles.intro}>
        <p className={styles.introTitle}>Call the respondent yourself</p>
        <p className={styles.introBody}>
          Talk to the respondent from your browser through our Twilio Voice account. Field Ranger
          places the call for you — you stay on this page, confirm the interview, then log the
          outcome before Accept or Reject.
        </p>
      </div>

      {!canCall ? (
        <div className={styles.missingPhone} role="status">
          <strong>No number on this response.</strong> Browser calling needs a respondent phone from
          Contacts (and assigned projects). Until those are wired, this demo uses mock numbers when
          present — otherwise calling stays disabled.
        </div>
      ) : null}

      <div className={styles.card}>
        <div className={styles.cardTop}>
          <div>
            <div className={styles.respondentName}>{item.respondentName}</div>
            <div className={styles.phoneRow}>
              <span className={`wm-call ${styles.phoneIcon}`} aria-hidden />
              <span className={styles.phone}>{phone ?? 'No number on file'}</span>
            </div>
          </div>
          {item.callRecord ? (
            <span className={styles.priorBadge}>
              Last: {outcomeLabel(item.callRecord.outcome)}
            </span>
          ) : null}
        </div>

        {phase === 'idle' || phase === 'ended' ? (
          <WuButton
            variant="primary"
            disabled={!canCall}
            onClick={startCall}
            style={{ marginTop: 12 }}
          >
            {phase === 'ended' ? 'Call again' : 'Call the respondent yourself'}
          </WuButton>
        ) : null}

        {phase === 'dialing' ? (
          <div className={styles.liveCall} role="status">
            <span className={`wm-progress-activity ${styles.spinner}`} aria-hidden />
            <div>
              <div className={styles.liveTitle}>Connecting via browser…</div>
              <div className={styles.liveSub}>{phone}</div>
            </div>
            <WuButton variant="outline" color="error" size="sm" onClick={endCall}>
              Cancel
            </WuButton>
          </div>
        ) : null}

        {phase === 'connected' ? (
          <div className={`${styles.liveCall} ${styles.liveConnected}`} role="status">
            <span className={styles.pulse} aria-hidden />
            <div>
              <div className={styles.liveTitle}>On call · {formatDuration(elapsed)}</div>
              <div className={styles.liveSub}>{item.respondentName}</div>
            </div>
            <WuButton variant="primary" color="error" size="sm" onClick={endCall}>
              End call
            </WuButton>
          </div>
        ) : null}
      </div>

      <div className={styles.script}>
        <div className={styles.scriptTitle}>Suggested checks</div>
        <ol className={styles.scriptList}>
          {SCRIPT_LINES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </div>

      {(phase === 'ended' || item.callRecord || outcome) &&
      phase !== 'dialing' &&
      phase !== 'connected' ? (
        <div className={styles.outcomeBlock}>
          <div className={styles.scriptTitle}>Call outcome</div>
          <div className={styles.outcomeGrid} role="radiogroup" aria-label="Call outcome">
            {OUTCOMES.map((option) => {
              const selected = outcome === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`${styles.outcomeChip} ${selected ? styles.outcomeChipActive : ''}`}
                  onClick={() => setOutcome(option.value)}
                >
                  <span className={styles.outcomeLabel}>{option.label}</span>
                  <span className={styles.outcomeHint}>{option.hint}</span>
                </button>
              );
            })}
          </div>
          <label className={styles.noteLabel} htmlFor={`qc-call-note-${item.id}`}>
            Note (optional)
          </label>
          <WuTextarea
            id={`qc-call-note-${item.id}`}
            value={note}
            rows={3}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything the reviewer should know…"
          />
          <div className={styles.outcomeFooter}>
            <span className={styles.charCount}>{note.length}/300</span>
            <WuButton variant="primary" onClick={saveOutcome} disabled={!outcome}>
              Save call result
            </WuButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
