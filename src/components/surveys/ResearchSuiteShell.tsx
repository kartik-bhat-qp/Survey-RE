'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { GlobalFooter } from '@/components/GlobalFooter';
import { AppHeaderContent } from '@/components/header/AppHeaderContent';
import { HeaderDataCenter } from '@/components/header/HeaderDataCenter';
import { SurveyFooterBrandSync } from '@/components/surveys/SurveyFooterBrandSync';
import { ClientHeaderLogo } from '@/components/surveys/ClientHeaderLogo';
import { SurveysAppHeaderContent } from '@/components/surveys/SurveysAppHeaderContent';
import { EssentialsAccountUnderReviewBanner } from '@/components/surveys/EssentialsAccountUnderReviewBanner';
import { SuspendedAccountGate } from '@/components/surveys/SuspendedAccountGate';
import { useSurveyFooterBrand } from '@/components/surveys/useSurveyFooterBrand';
import { useMounted } from '@/hooks/useMounted';
import { formatSurveySuiteFooterCopy } from '@/lib/survey-suite-footer-brand';
import {
  HEADER_BRAND_COLOR,
  MOCK_HEADER_CATEGORIES,
} from '@/data/mock-header-categories';
import { MOCK_HEADER_USER } from '@/data/mock-header-user';
import styles from './ResearchSuiteShell.module.css';

const WuAppHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAppHeader })),
  { ssr: false }
);
const WuToast = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToast })),
  { ssr: false }
);

export function ResearchSuiteShell({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  const footerBrand = useSurveyFooterBrand();
  const footerCopy = formatSurveySuiteFooterCopy(footerBrand);
  const { showToast } = useWuShowToast();

  return (
    <SuspendedAccountGate>
      <div className={styles.shell}>
        {mounted ? (
          <Suspense fallback={null}>
            <SurveyFooterBrandSync />
          </Suspense>
        ) : null}
        {mounted ? <WuToast /> : null}
        <header className={styles.header}>
          {mounted ? (
            <>
              <ClientHeaderLogo />
              <WuAppHeader
                productName="Surveys"
                categories={MOCK_HEADER_CATEGORIES}
                brandColor={HEADER_BRAND_COLOR}
                user={MOCK_HEADER_USER}
                DataCenter={<HeaderDataCenter />}
                onLogout={() => showToast({ message: 'Logged out', variant: 'success' })}
              >
                <AppHeaderContent>
                  <SurveysAppHeaderContent />
                </AppHeaderContent>
              </WuAppHeader>
            </>
          ) : (
            <div className={styles.headerPlaceholder} aria-hidden />
          )}
        </header>
        <div className={styles.body}>
          {mounted ? <EssentialsAccountUnderReviewBanner /> : null}
          <div className={styles.content}>{children}</div>
          <GlobalFooter copy={footerCopy} />
        </div>
      </div>
    </SuspendedAccountGate>
  );
}
