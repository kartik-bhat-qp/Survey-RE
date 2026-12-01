'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useWickUILib } from '@/components/ui/useWickUILib';
import {
  PHISHING_AGENT_OUTREACH_COPY,
  PHISHING_AGENT_OUTREACH_WINDOW,
  PHISHING_RADAR_TICKET_CREATED_TITLE,
  PHISHING_SEE_WHY_BOOK_LABEL,
  PHISHING_VERIFICATION_TURNAROUND,
  getAccountRadarTicket,
  isPublishSendPaused,
  radarTicketHref,
  scheduleCallWithRadarTicket,
  type RadarSupportTicket,
} from '@/data/mock-phishing-publish-hold';
import styles from './PhishingChatSupportModal.module.css';

interface PhishingChatSupportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When true, open directly on the schedule-call step. */
  initialScheduleCall?: boolean;
}

type Stage = 'chat' | 'phone';

type ChatLine =
  | { kind: 'system'; text: string }
  | { kind: 'agent'; name: string; text: string }
  | { kind: 'you'; text: string };

const HUMAN_INTRO: ChatLine[] = [
  { kind: 'system', text: 'Connecting you with an agent · Typical wait 15–30 min' },
  {
    kind: 'agent',
    name: 'Alex',
    text: 'Hi — I’m Alex from Trust & Safety. Thanks for waiting. I can see your open account review.',
  },
  {
    kind: 'agent',
    name: 'Alex',
    text: 'You can keep editing. If chat alone cannot clear publish and send, we can schedule a verification call.',
  },
];

export function PhishingChatSupportModal({
  open,
  onOpenChange,
  initialScheduleCall = false,
}: PhishingChatSupportModalProps) {
  const wick = useWickUILib();
  const [stage, setStage] = useState<Stage>('chat');
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [draft, setDraft] = useState('');
  const [humanTurns, setHumanTurns] = useState(0);
  const [offerPhone, setOfferPhone] = useState(false);
  const [queueEta, setQueueEta] = useState(18);
  const [radarTicket, setRadarTicket] = useState<RadarSupportTicket | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  function reset(): void {
    setStage(initialScheduleCall ? 'phone' : 'chat');
    setLines([]);
    setDraft('');
    setHumanTurns(0);
    setOfferPhone(false);
    setQueueEta(18);
    setRadarTicket(null);
    setScheduleError(null);
  }

  function handleOpenChange(nextOpen: boolean): void {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  }

  function runScheduleCallFlow(): void {
    // Fail-safe: do not create tickets after the hold was cleared (e.g. Exit mid-chat).
    if (!isPublishSendPaused()) {
      setScheduleError('This review was cleared. Refresh the page or reopen Chat Support if you still need help.');
      setStage('chat');
      return;
    }
    const ticket = scheduleCallWithRadarTicket(PHISHING_AGENT_OUTREACH_WINDOW);
    setScheduleError(null);
    setRadarTicket(ticket);
    setStage('phone');
  }

  useEffect(() => {
    if (!open) return;
    if (initialScheduleCall) {
      runScheduleCallFlow();
      return;
    }
    setStage('chat');
    setHumanTurns(0);
    setOfferPhone(false);
    setScheduleError(null);
    setRadarTicket(getAccountRadarTicket());
    setLines([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open / initialScheduleCall drive this reset
  }, [open, initialScheduleCall]);

  useEffect(() => {
    if (!open || stage !== 'chat') return;
    setLines([]);
    const timers = HUMAN_INTRO.map((line, index) =>
      window.setTimeout(() => {
        setLines((prev) => [...prev, line]);
      }, 600 + index * 900)
    );
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [open, stage]);

  useEffect(() => {
    if (!open || stage !== 'chat') return;
    const id = window.setInterval(() => {
      setQueueEta((prev) => Math.max(8, prev - 1));
    }, 4000);
    return () => window.clearInterval(id);
  }, [open, stage]);

  if (!open || !wick) return null;

  const {
    WuModal,
    WuModalHeader,
    WuModalContent,
    WuModalFooter,
    WuModalClose,
    WuButton,
    WuInput,
    WuAlert,
    WuCard,
  } = wick;

  function handleSend(): void {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    setLines((prev) => [...prev, { kind: 'you', text }]);

    const nextTurns = humanTurns + 1;
    setHumanTurns(nextTurns);
    window.setTimeout(() => {
      setOfferPhone(true);
      setLines((prev) => [
        ...prev,
        {
          kind: 'agent',
          name: 'Alex',
          text: 'Thanks — I’m reviewing this. Chat may not be enough to clear the hold. We can schedule a short verification call next.',
        },
      ]);
    }, 1200);
  }

  const headerTitle = stage === 'phone' ? PHISHING_SEE_WHY_BOOK_LABEL : 'Chat Support';

  return (
    <WuModal open onOpenChange={handleOpenChange} variant="action" size="md">
      <WuModalHeader>{headerTitle}</WuModalHeader>
      <WuModalContent>
        {stage === 'phone' ? (
          radarTicket ? (
            <div className={styles.phoneStep}>
              <WuAlert
                variant="success"
                Icon={<span className="wm-check" aria-hidden />}
                className={styles.ticketAlert}
              >
                {PHISHING_RADAR_TICKET_CREATED_TITLE}
                <span className={styles.ticketId}>
                  {' '}
                  ·{' '}
                  <Link
                    href={radarTicketHref(radarTicket.ticketId)}
                    className={styles.ticketLink}
                    onClick={() => handleOpenChange(false)}
                  >
                    {radarTicket.ticketId}
                  </Link>
                </span>
              </WuAlert>

              <p className={styles.bubbleText}>{PHISHING_AGENT_OUTREACH_COPY}</p>
              <WuCard className={styles.phoneCard}>
                <div className={styles.phoneCardRow}>
                  <span className={`wm-calendar ${styles.phoneIcon}`} aria-hidden />
                  <div>
                    <p className={styles.phoneLabel}>Call details</p>
                    <p className={styles.phoneWindow}>
                      {radarTicket.callSlotLabel || PHISHING_AGENT_OUTREACH_WINDOW}
                    </p>
                    <p className={styles.phoneHint}>{PHISHING_VERIFICATION_TURNAROUND}</p>
                  </div>
                </div>
              </WuCard>
            </div>
          ) : (
            <WuAlert variant="warning" Icon={<span className="wm-warning" aria-hidden />}>
              {scheduleError ??
                'We could not confirm the call window. Close this dialog and try Schedule a call again.'}
            </WuAlert>
          )
        ) : null}

        {stage === 'chat' ? (
          <div className={styles.chatShell}>
            {scheduleError ? (
              <WuAlert variant="warning" Icon={<span className="wm-warning" aria-hidden />}>
                {scheduleError}
              </WuAlert>
            ) : null}
            <WuAlert
              variant="info"
              Icon={<span className="wm-schedule" aria-hidden />}
              className={styles.waitAlert}
            >
              Agent queue · about <strong>{queueEta} min</strong> wait right now
            </WuAlert>

            <div className={styles.thread} role="log" aria-live="polite">
              {lines.map((line, index) => {
                if (line.kind === 'system') {
                  return (
                    <div key={`sys-${index}`} className={styles.systemBubble}>
                      <p className={styles.bubbleText}>{line.text}</p>
                    </div>
                  );
                }
                if (line.kind === 'agent') {
                  return (
                    <div key={`agent-${index}`} className={styles.agentBubble}>
                      <span className={styles.agentName}>{line.name}</span>
                      <p className={styles.bubbleText}>{line.text}</p>
                    </div>
                  );
                }
                return (
                  <div key={`you-${index}`} className={styles.youBubble}>
                    <span className={styles.agentName}>You</span>
                    <p className={styles.bubbleText}>{line.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </WuModalContent>
      <WuModalFooter>
        {stage === 'phone' ? (
          <WuButton color="primary" onClick={() => handleOpenChange(false)}>
            Done
          </WuButton>
        ) : null}
        {stage === 'chat' ? (
          offerPhone ? (
            <div className={styles.footerActions}>
              <WuModalClose variant="secondary">Close</WuModalClose>
              <WuButton color="primary" onClick={runScheduleCallFlow}>
                {PHISHING_SEE_WHY_BOOK_LABEL}
              </WuButton>
            </div>
          ) : (
            <div className={styles.compose}>
              <WuInput
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Message support…"
                aria-label="Chat message"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleSend();
                  }
                }}
              />
              <WuButton color="primary" onClick={handleSend} disabled={!draft.trim()}>
                Send
              </WuButton>
            </div>
          )
        ) : null}
      </WuModalFooter>
    </WuModal>
  );
}
