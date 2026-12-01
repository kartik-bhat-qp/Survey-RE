'use client';

import { useEffect, useState } from 'react';

import { Card } from '@field-ranger/components/shared/Card';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { delay } from '@field-ranger/data/mock-store';

import styles from './SettingsScreen.module.css';

export function SettingsScreen() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void delay(400).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <PageContainer>
        <SkeletonBar height={28} width="120px" />
        <SkeletonBar height={120} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <header className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>Manage account preferences.</p>
      </header>

      <Card className={styles.card}>
        <h2 className={styles.cardTitle}>QuestionPro</h2>
        <p className={styles.cardBody}>
          Your QuestionPro account is connected through sign-in. Sign out and sign in again to
          refresh your connection.
        </p>
      </Card>
    </PageContainer>
  );
}