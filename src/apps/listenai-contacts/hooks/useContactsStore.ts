'use client';

import { useSyncExternalStore } from 'react';

import { getState, subscribe } from '@listenai-contacts/data/mock-store';
import type { ListenAiContactsState } from '@listenai-contacts/types/models';

export function useContactsStore(): ListenAiContactsState {
  return useSyncExternalStore(subscribe, getState, getState);
}
