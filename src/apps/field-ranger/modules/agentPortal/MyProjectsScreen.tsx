'use client';

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { StatusBadge } from '@field-ranger/components/shared/StatusBadge';
import { delay } from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { Agent, Project } from '@field-ranger/types/models';

import styles from './MyProjectsScreen.module.css';

function resolveAgentId(agents: Agent[], email: string): string | null {
  return agents.find((a) => a.email === email)?.id ?? null;
}

export function MyProjectsScreen() {
  const navigate = useNavigate();
  const { projects, agents, currentUser, fieldAgentResponses } = useMockStore();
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

  const agentId = useMemo(
    () => resolveAgentId(agents, currentUser.email),
    [agents, currentUser.email],
  );

  const myProjects = useMemo((): Project[] => {
    if (!agentId) return [];
    return projects.filter((p) => p.agentIds.includes(agentId) && p.status !== 'DRAFT');
  }, [agentId, projects]);

  if (loading) {
    return (
      <PageContainer>
        <SkeletonBar height={28} width="160px" />
        <SkeletonBar height={120} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>My projects</h1>
        <p className={styles.pageSubtitle}>
          Your responses and how they were reviewed. Keep collecting in the Field mobile app.
        </p>
      </header>

      {myProjects.length === 0 ? (
        <EmptyState title="You are not on any project yet. Your project manager adds you." />
      ) : (
        <div className={styles.cardGrid}>
          {myProjects.map((project) => {
            const responseCount = fieldAgentResponses.filter((r) => r.projectId === project.id).length;
            return (
              <button
                key={project.id}
                type="button"
                className={styles.projectCard}
                onClick={() => navigate(`/my/projects/${project.id}`)}
              >
                <h2 className={styles.projectName}>{project.name}</h2>
                <StatusBadge status={project.status} />
                <p className={styles.projectMeta}>
                  {responseCount} synced response{responseCount === 1 ? '' : 's'}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
}