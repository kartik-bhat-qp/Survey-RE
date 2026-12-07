'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { importListContactsToProject } from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { Contact as ListContact } from '@listenai-contacts/types/models';
import type { ContactList } from '@listenai-contacts/types/models';

import styles from './AssignListToProjectModal.module.css';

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

type ProjectOption = { value: string; label: string };

interface AssignListToProjectModalProps {
  open: boolean;
  list: ContactList;
  contacts: ListContact[];
  selectedContactIds?: string[];
  onOpenChange: (open: boolean) => void;
}

export function AssignListToProjectModal({
  open,
  list,
  contacts,
  selectedContactIds,
  onOpenChange,
}: AssignListToProjectModalProps) {
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const { projects, agents } = useMockStore();
  const [projectOption, setProjectOption] = useState<ProjectOption | null>(null);
  const [busy, setBusy] = useState(false);

  const projectOptions = useMemo(
    () =>
      projects
        .filter((project) => {
          if (project.collectionMode !== 'ASSIGNED') return false;
          const agentIds = project.agentIds ?? [];
          return agents.some(
            (agent) =>
              agent.status !== 'DEACTIVATED' &&
              agent.roles.includes('FIELD_AGENT') &&
              agentIds.includes(agent.id),
          );
        })
        .map((project) => ({ value: project.id, label: project.name })),
    [agents, projects],
  );

  useEffect(() => {
    if (!open) return;
    setProjectOption(projectOptions[0] ?? null);
    setBusy(false);
  }, [open, projectOptions]);

  const sourceContacts = useMemo(() => {
    if (selectedContactIds && selectedContactIds.length > 0) {
      const selected = new Set(selectedContactIds);
      return contacts.filter((contact) => selected.has(contact.id));
    }
    return contacts;
  }, [contacts, selectedContactIds]);

  const handleAssign = () => {
    if (!projectOption || sourceContacts.length === 0) return;
    setBusy(true);
    const project = projects.find((p) => p.id === projectOption.value) ?? null;
    if (!project) {
      setBusy(false);
      return;
    }
    const agentIds = project.agentIds
      .map((id) => agents.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .filter((a) => a.status !== 'DEACTIVATED' && a.roles.includes('FIELD_AGENT'))
      .map((a) => a.id);

    const result = importListContactsToProject(
      projectOption.value,
      { id: list.id, name: list.name },
      sourceContacts.map((contact) => ({
        name: contact.name,
        phone: contact.phone || '',
        email: contact.email || null,
      })),
      agentIds,
    );
    setBusy(false);
    onOpenChange(false);
    showToast({
      message:
        result.skipped > 0
          ? `${result.added} contact${result.added === 1 ? '' : 's'} added · ${result.skipped} already on project. Auto-assigned to Field Agents.`
          : `${result.added} contact${result.added === 1 ? '' : 's'} added to project. Auto-assigned to Field Agents.`,
      variant: 'success',
    });
    navigate(`/projects/${projectOption.value}/contacts`);
  };

  if (!open) return null;

  return (
    <WuModal open={open} onOpenChange={onOpenChange} color="primary" size="lg" maxWidth={520}>
      <WuModalHeader>Assign to Project</WuModalHeader>
      <WuModalContent>
        <div className={styles.body}>
          <p className={styles.copy}>
            Add {sourceContacts.length} contact{sourceContacts.length === 1 ? '' : 's'} from{' '}
            <strong>{list.name}</strong> to an assigned-mode project. Contacts will be assigned
            to Field Agents right away.
          </p>

          {projectOptions.length === 0 ? (
            <p className={styles.empty}>
              No assigned-mode projects available. Create a project with Assigned collection mode
              first.
            </p>
          ) : (
            <WuSelect
              data={projectOptions}
              accessorKey={{ value: 'value', label: 'label' }}
              value={projectOption}
              onSelect={(option) => {
                if (
                  option &&
                  typeof option === 'object' &&
                  !Array.isArray(option) &&
                  'value' in option
                ) {
                  setProjectOption(option as ProjectOption);
                }
              }}
              placeholder="Select project"
            />
          )}
        </div>
      </WuModalContent>
      <WuModalFooter style={{ display: 'flex', gap: 8 }}>
        <WuModalClose variant="outline">Cancel</WuModalClose>
        <WuButton
          variant="primary"
          disabled={busy || !projectOption || sourceContacts.length === 0}
          onClick={handleAssign}
        >
          {busy ? 'Adding…' : 'Add to Project'}
        </WuButton>
      </WuModalFooter>
    </WuModal>
  );
}
