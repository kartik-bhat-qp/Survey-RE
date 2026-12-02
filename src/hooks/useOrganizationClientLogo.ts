'use client';

import { useCallback, useEffect } from 'react';
import type { OrganizationClientLogo } from '@/data/mock-organization';
import { usePersistedState } from '@/hooks/usePersistedState';

export const ORGANIZATION_CLIENT_LOGO_KEY = 'organization-client-logo';

const CLIENT_LOGO_EVENT = 'survey-re:client-logo';

export function useOrganizationClientLogo() {
  const [logo, setLogo] = usePersistedState<OrganizationClientLogo | null>(
    ORGANIZATION_CLIENT_LOGO_KEY,
    null
  );

  useEffect(() => {
    function onChange(event: Event) {
      const next = (event as CustomEvent<OrganizationClientLogo | null>).detail ?? null;
      setLogo(next);
    }
    window.addEventListener(CLIENT_LOGO_EVENT, onChange);
    return () => window.removeEventListener(CLIENT_LOGO_EVENT, onChange);
  }, [setLogo]);

  const updateLogo = useCallback(
    (next: OrganizationClientLogo | null) => {
      setLogo(next);
      window.dispatchEvent(new CustomEvent(CLIENT_LOGO_EVENT, { detail: next }));
    },
    [setLogo]
  );

  return [logo, updateLogo] as const;
}
