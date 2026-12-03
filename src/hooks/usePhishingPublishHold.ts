'use client';

import { useSyncExternalStore } from 'react';
import {
  PHISHING_HOLD_CHANGED,
  PHISHING_SCAN_REVIEWING_CHANGED,
  isAccountSuspended,
  isPublishSendPaused,
  readPhishingHoldState,
  readPhishingScanReviewing,
  type PhishingPublishHoldState,
} from '@/data/mock-phishing-publish-hold';

function subscribeHold(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(PHISHING_HOLD_CHANGED, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(PHISHING_HOLD_CHANGED, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function subscribeScanReviewing(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener(PHISHING_SCAN_REVIEWING_CHANGED, onChange);
  return () => window.removeEventListener(PHISHING_SCAN_REVIEWING_CHANGED, onChange);
}

const EMPTY_HOLD: PhishingPublishHoldState = {
  account: {
    publishSendPaused: false,
    suspended: false,
    reviewRequestCaseId: null,
    flaggedMatches: [],
    flaggedSurveyId: null,
    spamAlert: null,
    radarTicket: null,
    radarTickets: [],
  },
  cases: [],
  verification: {
    emailStatus: 'Verified',
    phoneStatus: 'Verified',
    phone2faStatus: 'Unverified',
    aiCheckStatus: 'Verified',
    abuseCount: 0,
    lastNote: '',
  },
};

export function usePhishingHoldState(): PhishingPublishHoldState {
  return useSyncExternalStore(
    subscribeHold,
    readPhishingHoldState,
    () => EMPTY_HOLD
  );
}

export function usePublishSendPaused(): boolean {
  return useSyncExternalStore(
    subscribeHold,
    isPublishSendPaused,
    () => false
  );
}

export function useAccountSuspended(): boolean {
  return useSyncExternalStore(
    subscribeHold,
    isAccountSuspended,
    () => false
  );
}

export function usePhishingScanReviewing(): boolean {
  return useSyncExternalStore(
    subscribeScanReviewing,
    readPhishingScanReviewing,
    () => false
  );
}
