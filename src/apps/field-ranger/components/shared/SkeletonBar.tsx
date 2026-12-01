'use client';

import styles from './SkeletonBar.module.css';

interface SkeletonBarProps {
  width?: number | string;
  height?: number;
  className?: string;
}

export function SkeletonBar({ width = '100%', height = 12, className }: SkeletonBarProps) {
  return (
    <div
      className={`${styles.bar} fr-skeleton-pulse ${className ?? ''}`}
      style={{ width, height }}
      aria-hidden
    />
  );
}