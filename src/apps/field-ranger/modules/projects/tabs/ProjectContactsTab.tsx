'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { SegmentedTabs } from '@field-ranger/components/shared/SegmentedTabs';
import {
  addContactsToProject,
  bulkAssignContacts,
  delay,
  generateContactId,
  removeContactFromProject,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { Contact } from '@field-ranger/types/models';

import styles from './ProjectContactsTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuTable = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTable })),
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
const WuFormGroup = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuFormGroup })),
  { ssr: false },
);
const WuLabel = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuLabel })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);
type AgentOption = { value: string; label: string };

export function ProjectContactsTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const { contacts, agents } = useMockStore();
  const { showToast } = useWuShowToast();

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Contact[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [manual, setManual] = useState({ name: '', phone: '', email: '' });
  const [reassignAgentId, setReassignAgentId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [addMode, setAddMode] = useState<'upload' | 'manual'>('manual');

  const projectContacts = useMemo(
    () => contacts.filter((c) => c.projectId === project.id),
    [contacts, project.id],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return projectContacts;
    return projectContacts.filter((c) => {
      const agent = agents.find((a) => a.id === c.assignedAgentId);
      const hay = [c.name, c.phone, c.email ?? '', agent?.name ?? ''].join(' ').toLowerCase();
      return hay.includes(term);
    });
  }, [projectContacts, search, agents]);

  const agentOptions: AgentOption[] = useMemo(
    () =>
      project.agentIds
        .map((id) => agents.find((a) => a.id === id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
        .map((a) => ({ value: a.id, label: a.name })),
    [project.agentIds, agents],
  );

  const columns = useMemo(
    () =>
      [
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'phone', header: 'Phone' },
      {
        id: 'email',
        header: 'Email',
        cell: ({ row }) => row.original.email ?? '—',
      },
      {
        id: 'agent',
        header: 'Agent',
        cell: ({ row }) => {
          const agent = agents.find((a) => a.id === row.original.assignedAgentId);
          return agent?.name ?? 'Unassigned';
        },
      },
      {
        id: 'rowActions',
        header: '',
        cell: ({ row }) => (
          <div style={{ display: 'flex', gap: 8 }}>
            <WuButton
              variant="link"
              onClick={() => {
                setSelected([row.original]);
                setReassignOpen(true);
              }}
            >
              Edit contact
            </WuButton>
            <WuButton variant="link" color="error" onClick={() => setDeleteTarget(row.original)}>
              Delete contact
            </WuButton>
          </div>
        ),
      },
      ] as IWuTableColumnDef<Contact>[],
    [agents],
  );

  const rowSelection: IWuTableRowSelection<Contact> = {
    isEnabled: true,
    selectedRows: selected,
    onRowSelect: (next) => {
      setSelected((prev) => (typeof next === 'function' ? next(prev) : next));
    },
    rowUniqueKey: 'id',
  };

  const saveManualContact = useCallback(() => {
    const name = manual.name.trim();
    const phone = manual.phone.trim();
    if (!name || !phone) return;
    setSaving(true);
    void delay(300).then(() => {
      const contact: Contact = {
        id: generateContactId(),
        projectId: project.id,
        name,
        phone,
        email: manual.email.trim() || null,
        assignedAgentId: null,
        waveName: null,
        status: 'NOT_STARTED',
        lastActivityAt: null,
      };
      addContactsToProject(project.id, [contact]);
      setSaving(false);
      setManual({ name: '', phone: '', email: '' });
      setAddOpen(false);
      showToast({ message: 'Contact added.', variant: 'success' });
    });
  }, [manual, project.id, showToast]);

  const saveReassign = () => {
    const ids = selected.map((c) => c.id);
    bulkAssignContacts(ids, reassignAgentId);
    setReassignOpen(false);
    setSelected([]);
    showToast({ message: 'Contacts reassigned.', variant: 'success' });
  };

  const deleteContact = () => {
    if (!deleteTarget) return;
    removeContactFromProject(deleteTarget.id);
    showToast({ message: 'Contact removed.', variant: 'success' });
    setDeleteTarget(null);
  };

  return (
    <div>
      <div className={styles.header}>
        <h2 className={styles.title}>Contacts</h2>
        <div className={styles.actions}>
          <WuButton
            variant="outline"
            disabled={selected.length === 0}
            onClick={() => setReassignOpen(true)}
          >
            Assign to agent
          </WuButton>
          <WuButton variant="primary" onClick={() => setAddOpen(true)}>
            Add contacts
          </WuButton>
        </div>
      </div>

      <div className={styles.search}>
        <WuInput
          variant="outlined"
          placeholder="Search name, phone, email or agent"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {project.collectionMode !== 'ASSIGNED' ? (
        <EmptyState
          title="Contacts are for assigned projects"
          description="This project uses open / intercept collection."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No contacts on this project"
          description="Add contacts to assign them to field agents."
          action={
            <WuButton variant="primary" onClick={() => setAddOpen(true)}>
              Add contacts
            </WuButton>
          }
        />
      ) : (
        <WuTable
          data={filtered as unknown[]}
          columns={columns as unknown as IWuTableColumnDef<unknown>[]}
          variant="unstyled"
          size="default"
          tableLayout="fixed"
          sort={{ enabled: true }}
          rowSelection={rowSelection as unknown as IWuTableRowSelection<unknown>}
          isLoading={false}
        />
      )}

      {addOpen ? (
        <WuModal open={addOpen} onOpenChange={setAddOpen} variant="action" size="md">
          <WuModalHeader>Add Contacts</WuModalHeader>
          <WuModalContent>
            <p style={{ fontSize: 14, color: 'var(--fr-gray-600)', marginTop: 0 }}>
              Upload a CSV or Excel file, or add contacts manually.
            </p>
            <SegmentedTabs
              items={[
                { id: 'upload', label: 'Upload' },
                { id: 'manual', label: 'Manual' },
              ]}
              activeId={addMode}
              onChange={(id) => setAddMode(id as 'upload' | 'manual')}
            />
            {addMode === 'upload' ? (
              <div className={styles.dropZone}>
                Drag and drop a CSV or Excel (.xlsx) file here
                <div>
                  <WuButton
                    variant="link"
                    onClick={() =>
                      showToast({
                        message: 'Template download started.',
                        variant: 'info',
                      })
                    }
                  >
                    Download template
                  </WuButton>
                </div>
              </div>
            ) : (
              <>
                <WuFormGroup
                  Label={<WuLabel>Full Name</WuLabel>}
                  Input={
                    <WuInput
                      variant="outlined"
                      value={manual.name}
                      onChange={(e) => setManual((m) => ({ ...m, name: e.target.value }))}
                    />
                  }
                />
                <WuFormGroup
                  Label={<WuLabel>Number</WuLabel>}
                  Input={
                    <WuInput
                      variant="outlined"
                      value={manual.phone}
                      onChange={(e) => setManual((m) => ({ ...m, phone: e.target.value }))}
                    />
                  }
                />
                <WuFormGroup
                  Label={<WuLabel>Email</WuLabel>}
                  Input={
                    <WuInput
                      variant="outlined"
                      value={manual.email}
                      onChange={(e) => setManual((m) => ({ ...m, email: e.target.value }))}
                    />
                  }
                />
              </>
            )}
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton
              variant="primary"
              disabled={saving || addMode !== 'manual'}
              onClick={saveManualContact}
            >
              {saving ? 'Adding...' : 'Add contact'}
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      {reassignOpen ? (
        <WuModal open={reassignOpen} onOpenChange={setReassignOpen} variant="action" size="sm">
          <WuModalHeader>Reassign Contacts</WuModalHeader>
          <WuModalContent>
            <p style={{ fontSize: 14 }}>{selected.length} contact(s) selected</p>
            <WuSelect
              data={agentOptions}
              accessorKey={{ value: 'value', label: 'label' }}
              placeholder="Assign to agent"
              value={agentOptions.find((o) => o.value === reassignAgentId) ?? null}
              onSelect={(option) => {
                if (
                  option &&
                  !Array.isArray(option) &&
                  typeof option === 'object' &&
                  'value' in option
                ) {
                  setReassignAgentId((option as AgentOption).value);
                }
              }}
            />
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton variant="primary" onClick={saveReassign}>
              Save
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete contact"
        description={deleteTarget ? `Delete ${deleteTarget.name}?` : ''}
        confirmLabel="Delete"
        destructive
        onConfirm={deleteContact}
      />
    </div>
  );
}