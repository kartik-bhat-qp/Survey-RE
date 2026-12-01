'use client';

import Link from 'next/link';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { PhishingWhyModal } from '@/components/surveys/PhishingWhyModal';
import { PhishingChatSupportModal } from '@/components/surveys/PhishingChatSupportModal';
import { usePhishingHoldState, usePublishSendPaused } from '@/hooks/usePhishingPublishHold';
import {
  PHISHING_ACCOUNT_REVIEW_COPY,
  PHISHING_ACCOUNT_REVIEW_OUTREACH,
  PHISHING_SEE_WHY_LABEL,
  radarTicketHref,
} from '@/data/mock-phishing-publish-hold';
import styles from './EssentialsAccountUnderReviewBanner.module.css';

const WuAlert = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAlert })),
  { ssr: false }
);
const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);

export function EssentialsAccountUnderReviewBanner() {
  const underReview = usePublishSendPaused();
  const state = usePhishingHoldState();
  const [whyOpen, setWhyOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  if (!underReview) return null;

  const ticket = state.account.radarTicket;

  function openWhy(): void {
    setChatOpen(false);
    setWhyOpen(true);
  }

  function openChat(): void {
    setWhyOpen(false);
    setChatOpen(true);
  }

  return (
    <>
      <div className={styles.bar}>
        <WuAlert
          variant="warning"
          className={styles.alert}
          Icon={<span className={`wm-warning ${styles.icon}`} aria-hidden />}
        >
          <span className={styles.title}>Account under review</span>
          <span className={styles.copy}>
            {PHISHING_ACCOUNT_REVIEW_COPY}
            {ticket ? (
              <>
                {' '}
                Support ticket{' '}
                <Link href={radarTicketHref(ticket.ticketId)} className={styles.ticketLink}>
                  {ticket.ticketId}
                </Link>{' '}
                opened. {PHISHING_ACCOUNT_REVIEW_OUTREACH}
              </>
            ) : (
              <> {PHISHING_ACCOUNT_REVIEW_OUTREACH}</>
            )}{' '}
            <WuButton
              variant="link"
              className={styles.learnMoreBtn}
              onClick={openWhy}
              aria-haspopup="dialog"
            >
              {PHISHING_SEE_WHY_LABEL}
            </WuButton>
          </span>
        </WuAlert>
      </div>

      <PhishingWhyModal
        open={whyOpen}
        onOpenChange={setWhyOpen}
        onChatSupport={openChat}
      />

      <PhishingChatSupportModal
        open={chatOpen}
        onOpenChange={setChatOpen}
      />
    </>
  );
}
