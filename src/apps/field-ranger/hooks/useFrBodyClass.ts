'use client';

import { useEffect } from 'react';

const FR_APP_CLASS = 'fr-app';

export type FrPageBodyClass =
  | 'fr-projects-page'
  | 'fr-project-detail-page'
  | 'fr-create-project-page'
  | 'fr-agent-profile-page'
  | 'fr-contacts-page';

export function useFrBodyClass(): void {
  useEffect(() => {
    document.body.classList.add(FR_APP_CLASS);
    return () => {
      document.body.classList.remove(FR_APP_CLASS);
    };
  }, []);
}

export function useFrPageClass(pageClass: FrPageBodyClass | null): void {
  useEffect(() => {
    if (!pageClass) return;
    document.body.classList.add(pageClass);
    return () => {
      document.body.classList.remove(pageClass);
    };
  }, [pageClass]);
}