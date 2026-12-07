'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import {
  addLocationToProject,
  deployAgentToLocation,
  setAgentLocations,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { agentInitials } from '@field-ranger/lib/agentDisplay';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { Agent, Location } from '@field-ranger/types/models';

import styles from './ProjectLocationsTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);
const WuModal = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModal })),
  { ssr: false },
);
const WuModalHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalHeader })),
  { ssr: false },
);
const WuModalContent = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalContent })),
  { ssr: false },
);
const WuModalFooter = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalFooter })),
  { ssr: false },
);
const WuModalClose = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalClose })),
  { ssr: false },
);

type LocOption = { value: string; label: string };

function agentLocations(projectMap: Record<string, string[]>, agentId: string): string[] {
  return projectMap[agentId] ?? [];
}

export function ProjectLocationsTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const { agents, locations } = useMockStore();
  const { showToast } = useWuShowToast();

  const [deployAgent, setDeployAgent] = useState<Agent | null>(null);
  const [deployLocationId, setDeployLocationId] = useState<string | null>(null);
  const [addLocOpen, setAddLocOpen] = useState(false);
  const [addLocId, setAddLocId] = useState<string | null>(null);
  const [moveAgent, setMoveAgent] = useState<{ agent: Agent; fromLocationId: string } | null>(
    null,
  );
  const [moveTargetId, setMoveTargetId] = useState<string | null>(null);

  const projectLocations = useMemo(
    () =>
      project.locationIds
        .map((id) => locations.find((l) => l.id === id))
        .filter((l): l is Location => Boolean(l)),
    [locations, project.locationIds],
  );

  const projectAgents = useMemo(
    () => agents.filter((a) => project.agentIds.includes(a.id)),
    [agents, project.agentIds],
  );

  const map = project.agentLocationMap ?? {};

  const unassigned = useMemo(
    () => projectAgents.filter((a) => agentLocations(map, a.id).length === 0),
    [map, projectAgents],
  );

  const agentsByLocation = useMemo(() => {
    const result: Record<string, Agent[]> = {};
    projectLocations.forEach((loc) => {
      result[loc.id] = projectAgents.filter((a) => agentLocations(map, a.id).includes(loc.id));
    });
    return result;
  }, [map, projectAgents, projectLocations]);

  const locationOptions: LocOption[] = projectLocations.map((l) => ({
    value: l.id,
    label: l.name,
  }));

  const availableOrgLocations: LocOption[] = locations
    .filter((l) => !l.isArchived && !project.locationIds.includes(l.id))
    .map((l) => ({ value: l.id, label: l.name }));

  const moveOptions: LocOption[] = [
    { value: '__unassigned__', label: 'Unassigned (reserve)' },
    ...locationOptions.filter((o) => o.value !== moveAgent?.fromLocationId),
  ];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerCopy}>
          <h2 className={styles.title}>Locations</h2>
          <p className={styles.subtitle}>
            See how many agents are at each site, move people between locations, and keep a
            reserve pool ready to deploy.
          </p>
        </div>
        <WuButton
          variant="outlined"
          onClick={() => {
            setAddLocId(null);
            setAddLocOpen(true);
          }}
          disabled={availableOrgLocations.length === 0}
        >
          Add location
        </WuButton>
      </div>

      {projectLocations.length === 0 && unassigned.length === 0 ? (
        <EmptyState
          title="No locations on this project"
          description="Add interview locations, then assign agents from the reserve pool."
          action={
            <WuButton variant="primary" onClick={() => setAddLocOpen(true)}>
              Add location
            </WuButton>
          }
        />
      ) : (
        <div className={styles.board}>
          {projectLocations.map((loc) => {
            const roster = agentsByLocation[loc.id] ?? [];
            return (
              <section key={loc.id} className={styles.column}>
                <div className={styles.columnHead}>
                  <div>
                    <h3 className={styles.columnTitle}>{loc.name}</h3>
                    <p className={styles.columnMeta}>
                      {roster.length} agent{roster.length === 1 ? '' : 's'} · {loc.radiusKm} km
                      geofence
                    </p>
                  </div>
                </div>
                <ul className={styles.roster}>
                  {roster.map((agent) => (
                    <li key={agent.id} className={styles.agentRow}>
                      <span
                        className={styles.avatar}
                        style={{ background: agent.color }}
                        aria-hidden
                      >
                        {agentInitials(agent.name)}
                      </span>
                      <div className={styles.agentCopy}>
                        <div className={styles.agentName}>{agent.name}</div>
                        <div className={styles.agentMeta}>{agent.email}</div>
                      </div>
                      <WuButton
                        variant="link"
                        size="sm"
                        onClick={() => {
                          setMoveAgent({ agent, fromLocationId: loc.id });
                          setMoveTargetId(null);
                        }}
                      >
                        Move
                      </WuButton>
                    </li>
                  ))}
                  {roster.length === 0 ? (
                    <li className={styles.emptyRoster}>No one assigned</li>
                  ) : null}
                </ul>
              </section>
            );
          })}

          <section className={`${styles.column} ${styles.reserveColumn}`}>
            <div className={styles.columnHead}>
              <div>
                <h3 className={styles.columnTitle}>Unassigned · Reserve</h3>
                <p className={styles.columnMeta}>
                  {unassigned.length} agent{unassigned.length === 1 ? '' : 's'} ready to deploy
                </p>
              </div>
            </div>
            <ul className={styles.roster}>
              {unassigned.map((agent) => (
                <li key={agent.id} className={styles.agentRow}>
                  <span className={styles.avatar} style={{ background: agent.color }} aria-hidden>
                    {agentInitials(agent.name)}
                  </span>
                  <div className={styles.agentCopy}>
                    <div className={styles.agentName}>{agent.name}</div>
                    <div className={styles.agentMeta}>Reserve pool</div>
                  </div>
                  <WuButton
                    variant="primary"
                    size="sm"
                    disabled={projectLocations.length === 0}
                    onClick={() => {
                      setDeployAgent(agent);
                      setDeployLocationId(projectLocations[0]?.id ?? null);
                    }}
                  >
                    Deploy
                  </WuButton>
                </li>
              ))}
              {unassigned.length === 0 ? (
                <li className={styles.emptyRoster}>Reserve pool is empty</li>
              ) : null}
            </ul>
          </section>
        </div>
      )}

      <WuModal
        open={Boolean(deployAgent)}
        onOpenChange={(open) => {
          if (!open) setDeployAgent(null);
        }}
        size="sm"
      >
        <WuModalHeader>Deploy to location</WuModalHeader>
        <WuModalContent>
          <p className={styles.modalCopy}>
            Send <strong>{deployAgent?.name}</strong> from the reserve pool to a project
            location. They’ll get a mock invite to accept the assignment.
          </p>
          <WuSelect
            variant="outlined"
            aria-label="Deploy location"
            data={locationOptions}
            accessorKey={{ value: 'value', label: 'label' }}
            value={locationOptions.find((o) => o.value === deployLocationId)}
            onSelect={(opt) =>
              setDeployLocationId((opt as LocOption | undefined)?.value ?? null)
            }
          />
        </WuModalContent>
        <WuModalFooter style={{ display: 'flex', gap: 8 }}>
          <WuModalClose variant="outline">Cancel</WuModalClose>
          <WuButton
            variant="primary"
            disabled={!deployAgent || !deployLocationId}
            onClick={() => {
              if (!deployAgent || !deployLocationId) return;
              deployAgentToLocation(project.id, deployAgent.id, deployLocationId);
              const locName =
                projectLocations.find((l) => l.id === deployLocationId)?.name ?? 'location';
              showToast({
                message: `Invite sent to ${deployAgent.name} for ${locName}`,
                variant: 'success',
              });
              setDeployAgent(null);
            }}
          >
            Send deploy invite
          </WuButton>
        </WuModalFooter>
      </WuModal>

      <WuModal
        open={Boolean(moveAgent)}
        onOpenChange={(open) => {
          if (!open) setMoveAgent(null);
        }}
        size="sm"
      >
        <WuModalHeader>Move agent</WuModalHeader>
        <WuModalContent>
          <p className={styles.modalCopy}>
            Move <strong>{moveAgent?.agent.name}</strong> to another location or back to the
            reserve pool.
          </p>
          <WuSelect
            variant="outlined"
            aria-label="Target location"
            data={moveOptions}
            accessorKey={{ value: 'value', label: 'label' }}
            value={moveOptions.find((o) => o.value === moveTargetId)}
            onSelect={(opt) => setMoveTargetId((opt as LocOption | undefined)?.value ?? null)}
          />
        </WuModalContent>
        <WuModalFooter style={{ display: 'flex', gap: 8 }}>
          <WuModalClose variant="outline">Cancel</WuModalClose>
          <WuButton
            variant="primary"
            disabled={!moveAgent || !moveTargetId}
            onClick={() => {
              if (!moveAgent || !moveTargetId) return;
              if (moveTargetId === '__unassigned__') {
                setAgentLocations(project.id, moveAgent.agent.id, []);
                showToast({
                  message: `${moveAgent.agent.name} moved to reserve pool`,
                  variant: 'success',
                });
              } else {
                const current = agentLocations(map, moveAgent.agent.id).filter(
                  (id) => id !== moveAgent.fromLocationId,
                );
                setAgentLocations(project.id, moveAgent.agent.id, [
                  ...new Set([...current, moveTargetId]),
                ]);
                showToast({
                  message: `${moveAgent.agent.name} moved`,
                  variant: 'success',
                });
              }
              setMoveAgent(null);
            }}
          >
            Move
          </WuButton>
        </WuModalFooter>
      </WuModal>

      <WuModal open={addLocOpen} onOpenChange={setAddLocOpen} size="sm">
        <WuModalHeader>Add location</WuModalHeader>
        <WuModalContent>
          {availableOrgLocations.length === 0 ? (
            <p className={styles.modalCopy}>All organisation locations are already on this project.</p>
          ) : (
            <WuSelect
              variant="outlined"
              aria-label="Location"
              data={availableOrgLocations}
              accessorKey={{ value: 'value', label: 'label' }}
              value={availableOrgLocations.find((o) => o.value === addLocId)}
              onSelect={(opt) => setAddLocId((opt as LocOption | undefined)?.value ?? null)}
            />
          )}
        </WuModalContent>
        <WuModalFooter style={{ display: 'flex', gap: 8 }}>
          <WuModalClose variant="outline">Cancel</WuModalClose>
          <WuButton
            variant="primary"
            disabled={!addLocId}
            onClick={() => {
              if (!addLocId) return;
              addLocationToProject(project.id, addLocId);
              showToast({ message: 'Location added to project', variant: 'success' });
              setAddLocOpen(false);
            }}
          >
            Add
          </WuButton>
        </WuModalFooter>
      </WuModal>
    </div>
  );
}
