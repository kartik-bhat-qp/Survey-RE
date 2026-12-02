'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { ClientHeaderLogo } from '@/components/surveys/ClientHeaderLogo';
import { AppHeaderContent } from '@/components/header/AppHeaderContent';
import { HeaderDataCenter } from '@/components/header/HeaderDataCenter';
import {
  HEADER_BRAND_COLOR,
  MOCK_HEADER_CATEGORIES,
} from '@/data/mock-header-categories';
import { MOCK_HEADER_USER } from '@/data/mock-header-user';
import { BiLiteAppHeaderBreadcrumb } from '@/components/bi-lite/BiLiteAppHeaderBreadcrumb';
import { BiLiteGlobalFooter } from '@/components/bi-lite/BiLiteGlobalFooter';
import { BiLiteSideNav } from '@/components/bi-lite/BiLiteSideNav';
import { useMounted } from '@/hooks/useMounted';
import { getBiHeaderProductName } from '@/lib/bi-header-product';
import styles from '@/components/DashboardShell.module.css';

const WuAppHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAppHeader })),
  { ssr: false }
);
const WuSidebar = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSidebar })),
  { ssr: false }
);
const WuToast = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToast })),
  { ssr: false }
);

export function BiLiteDashboardShell({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  const pathname = usePathname();
  const productName = getBiHeaderProductName(pathname);
  const { showToast } = useWuShowToast();

  return (
    <div className={styles.shell}>
      {mounted ? <WuToast /> : null}
      <header className={styles.header}>
        {mounted ? (
          <>
          <ClientHeaderLogo />
          <WuAppHeader
            productName={productName}
            categories={MOCK_HEADER_CATEGORIES}
            brandColor={HEADER_BRAND_COLOR}
            user={MOCK_HEADER_USER}
            DataCenter={<HeaderDataCenter />}
            onLogout={() => showToast({ message: 'Logged out', variant: 'success' })}
          >
            <AppHeaderContent>
              <BiLiteAppHeaderBreadcrumb />
            </AppHeaderContent>
          </WuAppHeader>
          </>
        ) : (
          <div className={styles.headerPlaceholder} aria-hidden />
        )}
      </header>
      <div className={styles.sidebarArea}>
        {mounted ? (
          <WuSidebar Sidebar={<BiLiteSideNav />} className={styles.sidebar}>
            <main className={styles.main}>
              <div className={styles.content}>{children}</div>
              <BiLiteGlobalFooter />
            </main>
          </WuSidebar>
        ) : (
          <main className={styles.main}>
            <div className={styles.content}>{children}</div>
            <BiLiteGlobalFooter />
          </main>
        )}
      </div>
    </div>
  );
}
