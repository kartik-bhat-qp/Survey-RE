'use client';

import type { ReactNode } from 'react';

import styles from './Breadcrumb.module.css';

export interface BreadcrumbItem {
  id: string;
  label: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  const nodes: ReactNode[] = [];

  items.forEach((item, index) => {
    if (index > 0) {
      nodes.push(
        <span key={`sep-${item.id}`} className={styles.sep} aria-hidden>
          /
        </span>
      );
    }

    const isLast = index === items.length - 1;
    if (isLast) {
      nodes.push(
        <span key={item.id} className={styles.current}>
          {item.label}
        </span>
      );
    } else if (item.onClick) {
      nodes.push(
        <button key={item.id} type="button" className={styles.link} onClick={item.onClick}>
          {item.label}
        </button>
      );
    } else {
      nodes.push(
        <span key={item.id} className={styles.link}>
          {item.label}
        </span>
      );
    }
  });

  return <nav className={styles.nav}>{nodes}</nav>;
}