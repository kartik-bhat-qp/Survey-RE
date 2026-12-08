'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import type { createBiSessionCatalog } from '@/data/bi-session-catalog';

export function useBiCatalog<T extends { id: number; name: string }>(catalog: ReturnType<typeof createBiSessionCatalog<T>>) {
  const snapshot = useSyncExternalStore(catalog.subscribe, catalog.snapshot, () => null);
  const items = useMemo(() => catalog.list(snapshot), [catalog, snapshot]);
  const { showToast } = useWuShowToast();

  function save(item: T, deleted = false) {
    const saved = catalog.save(item, deleted);
    if (!saved) showToast({ message: 'Could not save this change in this browser.', variant: 'error' });
    return saved;
  }

  return { items, save };
}
