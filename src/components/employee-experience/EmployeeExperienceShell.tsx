'use client';

import dynamic from 'next/dynamic';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { ClientHeaderLogo } from '@/components/surveys/ClientHeaderLogo';
import { SurveysHeaderActions } from '@/components/surveys/SurveysHeaderActions';
import { AppHeaderContent } from '@/components/header/AppHeaderContent';
import { HeaderDataCenter } from '@/components/header/HeaderDataCenter';
import {
  HEADER_BRAND_COLOR,
  MOCK_HEADER_CATEGORIES,
} from '@/data/mock-header-categories';
import { MOCK_HEADER_USER } from '@/data/mock-header-user';
import { useMounted } from '@/hooks/useMounted';
import styles from '@/components/surveys/ResearchSuiteShell.module.css';

const WuAppHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAppHeader })),
  { ssr: false }
);
const WuToast = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToast })),
  { ssr: false }
);

export function EmployeeExperienceShell({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  const { showToast } = useWuShowToast();

  return (
    <div className={styles.shell}>
      {mounted ? <WuToast /> : null}
      <header className={styles.header}>
        {mounted ? (
          <>
            <ClientHeaderLogo />
            <WuAppHeader
              productName="Employee Experience"
              categories={MOCK_HEADER_CATEGORIES}
              brandColor={HEADER_BRAND_COLOR}
              user={MOCK_HEADER_USER}
              DataCenter={<HeaderDataCenter />}
              onLogout={() => showToast({ message: 'Logged out', variant: 'success' })}
            >
              <AppHeaderContent>
                <SurveysHeaderActions />
              </AppHeaderContent>
            </WuAppHeader>
          </>
        ) : (
          <div className={styles.headerPlaceholder} aria-hidden />
        )}
      </header>
      <div className={styles.body}>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
