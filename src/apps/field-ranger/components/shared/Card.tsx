'use client';

import type { ReactNode } from 'react';

import styles from './Card.module.css';

interface CardProps {
  children: ReactNode;
  variant?: 'default' | 'wizard';
  desktopWizardPadding?: boolean;
  className?: string;
}

export function Card({
  children,
  variant = 'default',
  desktopWizardPadding = false,
  className,
}: CardProps) {
  const variantClass = variant === 'wizard' ? styles.wizard : styles.default;
  const padClass = desktopWizardPadding ? styles.wizardDesktop : '';

  return (
    <div className={`${styles.card} ${variantClass} ${padClass} ${className ?? ''}`}>
      {children}
    </div>
  );
}