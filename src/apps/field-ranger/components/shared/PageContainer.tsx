'use client';

import type { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
  variant?: 'default' | 'projectDetail';
  className?: string;
}

export function PageContainer({
  children,
  variant = 'default',
  className,
}: PageContainerProps) {
  const baseClass = 'fr-page-container';
  const detailClass = variant === 'projectDetail' ? 'fr-page-container--project-detail' : '';
  return (
    <div className={`${baseClass} ${detailClass} ${className ?? ''}`.trim()}>{children}</div>
  );
}