'use client';

import styles from './MetricCard.module.css';
import { SkeletonBar } from './SkeletonBar';

export type MetricAccent =
  | 'indigo'
  | 'green'
  | 'amber'
  | 'red'
  | 'purple'
  | 'blue'
  | 'gray';

export type MetricValueTone = 'default' | 'green' | 'red' | 'purple';

const accentClass: Record<MetricAccent, string> = {
  indigo: styles.accentIndigo,
  green: styles.accentGreen,
  amber: styles.accentAmber,
  red: styles.accentRed,
  purple: styles.accentPurple,
  blue: styles.accentBlue,
  gray: styles.accentGray,
};

const valueToneClass: Record<MetricValueTone, string | undefined> = {
  default: undefined,
  green: styles.valueGreen,
  red: styles.valueRed,
  purple: styles.valuePurple,
};

interface MetricCardProps {
  label: string;
  value: string;
  subLabel?: string;
  accent?: MetricAccent;
  valueTone?: MetricValueTone;
  loading?: boolean;
}

export function MetricCard({
  label,
  value,
  subLabel,
  accent = 'indigo',
  valueTone = 'default',
  loading = false,
}: MetricCardProps) {
  if (loading) {
    return (
      <div className={styles.card}>
        <SkeletonBar height={40} width={8} />
        <SkeletonBar height={28} width="45%" />
        <SkeletonBar height={16} width="60%" />
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={`${styles.accent} ${accentClass[accent]}`} />
      <div className={`${styles.value} ${valueToneClass[valueTone] ?? ''}`}>{value}</div>
      <div className={styles.label}>{label}</div>
      {subLabel ? <div className={styles.sub}>{subLabel}</div> : null}
    </div>
  );
}