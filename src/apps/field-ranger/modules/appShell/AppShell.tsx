'use client';

import '@field-ranger/styles/tokens.css';
import '@field-ranger/styles/app.css';

import dynamic from 'next/dynamic';
import { useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import {
  HEADER_BRAND_COLOR,
  MOCK_HEADER_CATEGORIES,
} from '@/data/mock-header-categories';
import { MOCK_HEADER_USER } from '@/data/mock-header-user';
import { ClientHeaderLogo } from '@/components/surveys/ClientHeaderLogo';
import { HeaderDataCenter } from '@/components/header/HeaderDataCenter';
import { useMounted } from '@/hooks/useMounted';
import { SERVICE_NAME } from '@field-ranger/constants/appConstants';
import { useDevRole, useMockStore } from '@field-ranger/hooks/useMockStore';
import type { UserRole } from '@field-ranger/types/models';

import { FrSideNav } from './FrSideNav';
import styles from './AppShell.module.css';

const WuAppHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAppHeader })),
  { ssr: false },
);
const WuMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenu })),
  { ssr: false },
);
const WuMenuItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenuItem })),
  { ssr: false },
);
const WuSidebar = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSidebar })),
  { ssr: false },
);
const WuToast = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToast })),
  { ssr: false },
);

const DEV_ROLES: UserRole[] = ['MANAGER', 'QC_REVIEWER', 'FIELD_AGENT'];

export function AppShell() {
  const mounted = useMounted();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useWuShowToast();
  const { currentUser } = useMockStore();
  const { role, setDevRole } = useDevRole();
  const isCreateProject =
    location.pathname === '/projects/create' ||
    location.pathname.startsWith('/projects/create/');
  const showSidebar = currentUser.role !== 'FIELD_AGENT';

  const headerUser = useMemo(() => {
    const settings = MOCK_HEADER_USER.settings ?? [];
    const hasIntegrations = settings.some((item) => item.title === 'Integrations');
    if (hasIntegrations) return MOCK_HEADER_USER;
    return {
      ...MOCK_HEADER_USER,
      settings: [
        ...settings,
        {
          title: 'Integrations',
          url: '/integrations',
          canDisplay: true,
          displayIcon: true,
        },
      ],
    };
  }, []);

  function handleDevRoleChange(nextRole: UserRole) {
    setDevRole(nextRole);
    showToast({
      message: `Dev role set to ${nextRole.replace('_', ' ')}`,
      variant: 'success',
    });
    if (nextRole === 'FIELD_AGENT') {
      navigate('/my', { replace: true });
    } else {
      navigate('/projects', { replace: true });
    }
  }

  const roleLabel = (devRole: UserRole) =>
    devRole
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  const mainArea = (
    <main className={`${styles.main} ${isCreateProject ? styles.mainCreate : ''}`}>
      <div className={`${styles.content} ${isCreateProject ? styles.contentCreate : ''}`}>
        <Outlet />
      </div>
    </main>
  );

  return (
    <div className={`authenticated-app-shell ${styles.shell}`}>
      {mounted ? <WuToast /> : null}
      <header className={styles.header}>
        {mounted ? (
          <>
            <ClientHeaderLogo />
            <WuAppHeader
              productName={SERVICE_NAME}
              categories={MOCK_HEADER_CATEGORIES}
              brandColor={HEADER_BRAND_COLOR}
              user={headerUser}
              DataCenter={<HeaderDataCenter />}
              onLogout={() => showToast({ message: 'Logged out', variant: 'success' })}
            >
              <div className={styles.headerActions}>
                <WuMenu
                  position={{ align: 'end', side: 'bottom', sideOffset: 4 }}
                  Trigger={
                    <button
                      type="button"
                      className={styles.devRoleBtn}
                      aria-label={`Dev role: ${roleLabel(role)}`}
                      title={`Dev role: ${roleLabel(role)}`}
                    >
                      <span className="wm-manage-accounts" aria-hidden />
                    </button>
                  }
                >
                  {DEV_ROLES.map((devRole) => (
                    <WuMenuItem
                      key={devRole}
                      Icon={
                        role === devRole ? (
                          <span className="wm-check" aria-hidden />
                        ) : undefined
                      }
                      onClick={() => handleDevRoleChange(devRole)}
                    >
                      {roleLabel(devRole)}
                    </WuMenuItem>
                  ))}
                </WuMenu>
              </div>
            </WuAppHeader>
          </>
        ) : (
          <div className={styles.headerPlaceholder} aria-hidden />
        )}
      </header>
      <div className={styles.sidebarArea}>
        {mounted && showSidebar ? (
          <WuSidebar Sidebar={<FrSideNav />} className={styles.sidebar} defaultOpen={false}>
            {mainArea}
          </WuSidebar>
        ) : (
          mainArea
        )}
      </div>
    </div>
  );
}
