'use client';

import dynamic from 'next/dynamic';
import { NavLink, useLocation } from 'react-router-dom';

import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { UserRole } from '@field-ranger/types/models';

const WuSidebarContent = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSidebarContent })),
  { ssr: false },
);
const WuSidebarFooter = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSidebarFooter })),
  { ssr: false },
);
const WuSidebarMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSidebarMenu })),
  { ssr: false },
);
const WuSidebarItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSidebarItem })),
  { ssr: false },
);

type NavItem = {
  label: string;
  to: string;
  icon: string;
  matchPrefix?: boolean;
  roles: UserRole[];
};

const MAIN_NAV: NavItem[] = [
  {
    label: 'Projects',
    to: '/projects',
    icon: 'wm-folder-data',
    matchPrefix: true,
    roles: ['MANAGER', 'QC_REVIEWER'],
  },
  {
    label: 'Agents',
    to: '/agents',
    icon: 'wm-group',
    matchPrefix: true,
    roles: ['MANAGER'],
  },
  {
    label: 'Reviewers',
    to: '/reviewers',
    icon: 'wm-fact-check',
    matchPrefix: true,
    roles: ['MANAGER'],
  },
  {
    label: 'Locations',
    to: '/locations',
    icon: 'wm-location-on',
    matchPrefix: true,
    roles: ['MANAGER'],
  },
];

function pathActive(pathname: string, to: string, matchPrefix?: boolean): boolean {
  if (matchPrefix) {
    return pathname === to || pathname.startsWith(`${to}/`);
  }
  return pathname === to;
}

function FrNavItem({ item }: { item: NavItem }) {
  const location = useLocation();
  const isActive = pathActive(location.pathname, item.to, item.matchPrefix);

  return (
    <WuSidebarItem Icon={<span className={item.icon} aria-hidden />} isActive={isActive}>
      <NavLink to={item.to}>{item.label}</NavLink>
    </WuSidebarItem>
  );
}

export function FrSideNav() {
  const { currentUser } = useMockStore();
  const location = useLocation();
  const visibleMain = MAIN_NAV.filter((item) => item.roles.includes(currentUser.role));

  return (
    <>
      <WuSidebarContent>
        <WuSidebarMenu>
          {visibleMain.map((item) => (
            <FrNavItem key={item.to} item={item} />
          ))}
        </WuSidebarMenu>
      </WuSidebarContent>
      {currentUser.isAdmin ? (
        <WuSidebarFooter>
          <WuSidebarMenu>
            <WuSidebarItem
              Icon={<span className="wc-admin" aria-hidden />}
              isActive={pathActive(location.pathname, '/settings', true)}
            >
              <NavLink to="/settings">Settings</NavLink>
            </WuSidebarItem>
          </WuSidebarMenu>
        </WuSidebarFooter>
      ) : null}
    </>
  );
}