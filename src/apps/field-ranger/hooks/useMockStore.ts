'use client';

import { useCallback, useSyncExternalStore } from 'react';

import {
  getState,
  subscribe,
  mutate,
  setDevRole,
} from '@field-ranger/data/mock-store';
import type { FieldRangerMockState } from '@field-ranger/types/models';
import type { UserRole } from '@field-ranger/types/models';

export type { FieldRangerMockState };

export function useMockStore(): FieldRangerMockState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function useMockMutate() {
  return mutate;
}

export function useDevRole(): { role: UserRole; setDevRole: (role: UserRole) => void } {
  const { currentUser } = useMockStore();
  const setRole = useCallback((role: UserRole) => {
    setDevRole(role);
  }, []);
  return { role: currentUser.role, setDevRole: setRole };
}