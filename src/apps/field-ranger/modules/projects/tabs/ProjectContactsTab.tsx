'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import {
  addContactsToProject,
  autoAssignContacts,
  bulkAssignContacts,
  delay,
  generateContactId,
  importListContactsToProject,
  removeContactFromProject,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type { Contact } from '@field-ranger/types/models';
import {
  ensureContactsOnDefaultList,
  getDefaultContactListMeta,
  listContactLists,
  listContacts,
} from '@listenai-contacts/api';
import type { ContactList } from '@listenai-contacts/types/models';
import type { Contact as ListContact } from '@listenai-contacts/types/models';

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
const WuCheckbox = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCheckbox })),
  { ssr: false },
);

type AgentOption = { value: string; label: string };
type ListOption = { value: string; label: string };
type AssignFilter = 'all' | 'assigned';

export function ProjectContactsTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const { contacts, agents } = useMockStore();
  const { showToast } = useWuShowToast();

  const [search, setSearch] = useState('');
  const [assignFilter, setAssignFilter] = useState<AssignFilter>('all');
  const [selected, setSelected] = useState<Contact[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [fromListOpen, setFromListOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [manual, setManual] = useState({ name: '', phone: '', email: '' });
  const [reassignAgentId, setReassignAgentId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [orgLists, setOrgLists] = useState<ContactList[]>([]);
  const [listOption, setListOption] = useState<ListOption | null>(null);
  const [listContactsData, setListContactsData] = useState<ListContact[]>([]);
  const [pickedListContactIds, setPickedListContactIds] = useState<string[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const projectContacts = useMemo(
    () => contacts.filter((c) => c.projectId === project.id),
    [contacts, project.id],
  );

  const counts = useMemo(() => {
    const assigned = projectContacts.filter((c) => c.assignedAgentId).length;
    return {
      all: projectContacts.length,
      assigned,
    };
  }, [projectContacts]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return projectContacts.filter((c) => {
      if (assignFilter === 'assigned' && !c.assignedAgentId) return false;
      if (!term) return true;
      const agent = agents.find((a) => a.id === c.assignedAgentId);
      const hay = [c.name, c.phone, c.email ?? '', agent?.name ?? '', c.listName ?? '']
        .join(' ')
        .toLowerCase();
      return hay.includes(term);
    });
  }, [projectContacts, search, agents, assignFilter]);

  const agentOptions: AgentOption[] = useMemo(
    () =>
      project.agentIds
        .map((id) => agents.find((a) => a.id === id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
        .filter((a) => a.status !== 'DEACTIVATED' && a.roles.includes('FIELD_AGENT'))
        .map((a) => ({ value: a.id, label: a.name })),
    [project.agentIds, agents],
  );

  const listOptions = useMemo(
    () => orgLists.map((list) => ({ value: list.id, label: `${list.name} (${list.contactCount})` })),
    [orgLists],
  );

  useEffect(() => {
    if (!fromListOpen) return;
    void listContactLists('respondents').then((lists) => {
      setOrgLists(lists);
      const first = lists[0];
      setListOption(first ? { value: first.id, label: `${first.name} (${first.contactCount})` } : null);
    });
  }, [fromListOpen]);

  useEffect(() => {
    if (!fromListOpen || !listOption) {
      setListContactsData([]);
      setPickedListContactIds([]);
      return;
    }
    setLoadingList(true);
    void listContacts(listOption.value)
      .then((rows) => {
        setListContactsData(rows);
        setPickedListContactIds(rows.map((row) => row.id));
      })
      .finally(() => setLoadingList(false));
  }, [fromListOpen, listOption]);

  useEffect(() => {
    if (!assignOpen) return;
    if (reassignAgentId) return;
    if (agentOptions.length === 0) return;
    setReassignAgentId(agentOptions[0].value);
  }, [assignOpen, agentOptions, reassignAgentId]);

  const columns = useMemo(
    () =>
      [
        {
          accessorKey: 'name',
          header: 'Contact',
          cell: ({ row }) => (
            <div className={styles.nameCell}>
              <span className={styles.contactName}>{row.original.name}</span>
              {row.original.listName ? (
                <span className={styles.listTag}>{row.original.listName}</span>
              ) : null}
            </div>
          ),
        },
        {
          id: 'phone',
          header: 'Phone',
          cell: ({ row }) => <span className={styles.metaCell}>{row.original.phone || '—'}</span>,
        },
        {
          id: 'email',
          header: 'Email',
          cell: ({ row }) => (
            <span className={styles.metaCell}>{row.original.email ?? '—'}</span>
          ),
        },
        {
          id: 'agent',
          header: 'Field Agent',
          cell: ({ row }) => {
            const agent = agents.find((a) => a.id === row.original.assignedAgentId);
            return (
              <span className={agent ? styles.metaCell : styles.unassigned}>
                {agent?.name ?? '—'}
              </span>
            );
          },
        },
        {
          id: 'rowActions',
          header: '',
          sticky: 'right' as const,
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
          size: 160,
          cell: ({ row }) => (
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.rowActionBtn}
                onClick={() => {
                  setSelected([row.original]);
                  setAssignOpen(true);
                }}
              >
                Assign
              </button>
              <button
                type="button"
                className={`${styles.rowActionBtn} ${styles.rowActionDanger}`}
                onClick={() => setDeleteTarget(row.original)}
              >
                Remove
              </button>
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
    if (!name) return;

    const agentIds = agentOptions.map((o) => o.value);
    let chosenAgentId: string | null = null;
    if (agentIds.length > 0) {
      const assignedCounts: Record<string, number> = Object.fromEntries(
        agentIds.map((id) => [id, 0]),
      );
      projectContacts.forEach((c) => {
        if (!c.assignedAgentId) return;
        if (assignedCounts[c.assignedAgentId] === undefined) return;
        assignedCounts[c.assignedAgentId] += 1;
      });
      chosenAgentId = agentIds.reduce((best, id) => {
        return assignedCounts[id] < assignedCounts[best] ? id : best;
      }, agentIds[0]);
    }

    setSaving(true);
    void delay(300).then(() => {
      const phone = manual.phone.trim() || '—';
      const email = manual.email.trim() || null;
      const defaultList = getDefaultContactListMeta();
      ensureContactsOnDefaultList(
        [{ name, email, phone: phone === '—' ? '' : phone }],
        'respondents',
      );
      const contact: Contact = {
        id: generateContactId(),
        projectId: project.id,
        name,
        phone,
        email,
        assignedAgentId: chosenAgentId,
        waveName: null,
        status: 'NOT_STARTED',
        lastActivityAt: null,
        listName: defaultList.name,
        sourceListId: defaultList.id,
      };
      addContactsToProject(project.id, [contact]);
      setSaving(false);
      setManual({ name: '', phone: '', email: '' });
      setAddOpen(false);
      showToast({
        message: chosenAgentId
          ? 'Respondent added to Default list and assigned to a Field Agent.'
          : 'Respondent added to Default list. Assign a Field Agent when ready.',
        variant: 'success',
      });
    });
  }, [agentOptions, manual, project.id, projectContacts, showToast]);

  const saveAssign = () => {
    if (!reassignAgentId) return;
    const ids = selected.map((c) => c.id);
    bulkAssignContacts(ids, reassignAgentId);
    setAssignOpen(false);
    setSelected([]);
    showToast({ message: 'Contacts assigned to Field Agents.', variant: 'success' });
  };

  const runAutoAssign = () => {
    const agentIds = agentOptions.map((o) => o.value);
    if (agentIds.length === 0) {
      showToast({ message: 'Add Field Agents to this project first.', variant: 'error' });
      return;
    }
    const scopeIds =
      selected.length > 0
        ? selected.map((c) => c.id)
        : projectContacts.map((c) => c.id);
    if (scopeIds.length === 0) {
      showToast({ message: 'No contacts to distribute.', variant: 'info' });
      return;
    }
    const count = autoAssignContacts(scopeIds, agentIds);
    setAutoOpen(false);
    setSelected([]);
    showToast({
      message: `Auto-assigned ${count} contact${count === 1 ? '' : 's'} across ${agentIds.length} field agent${agentIds.length === 1 ? '' : 's'}.`,
      variant: 'success',
    });
  };

  const importFromList = () => {
    if (!listOption) return;
    const list = orgLists.find((item) => item.id === listOption.value);
    if (!list) return;
    const rows = listContactsData
      .filter((contact) => pickedListContactIds.includes(contact.id))
      .map((contact) => ({
        name: contact.name,
        phone: contact.phone || '',
        email: contact.email || null,
      }));
    if (rows.length === 0) {
      showToast({
        message: 'Select at least one respondent.',
        variant: 'info',
      });
      return;
    }
    const agentIds = agentOptions.map((o) => o.value);
    const result = importListContactsToProject(
      project.id,
      { id: list.id, name: list.name },
      rows,
      agentIds.length > 0 ? agentIds : undefined,
    );

    setFromListOpen(false);
    const assignedNote =
      agentIds.length > 0
        ? ' Auto-assigned to Field Agents.'
        : ' Assign Field Agents when ready.';
    showToast({
      message:
        result.skipped > 0
          ? `${result.added} added · ${result.skipped} already on this project.${assignedNote}`
          : `${result.added} respondent${result.added === 1 ? '' : 's'} added from list.${assignedNote}`,
      variant: 'success',
    });
  };

  const deleteContact = () => {
    if (!deleteTarget) return;
    removeContactFromProject(deleteTarget.id);
    showToast({ message: 'Contact removed.', variant: 'success' });
    setDeleteTarget(null);
  };

  if (project.collectionMode !== 'ASSIGNED') {
    return (
      <div>
        <div className={styles.header}>
          <div className={styles.headerCopy}>
            <h2 className={styles.title}>Contacts</h2>
            <p className={styles.subtitle}>
              Predefined respondents are only used in Assigned projects. This project uses Open /
              Intercept.
            </p>
          </div>
        </div>
        <EmptyState
          title="Contacts are for assigned projects"
          description="Switch to Assigned collection mode to add predefined respondents and assign them to Field Agents."
        />
      </div>
    );
  }

  return (
    <div>
      <div className={styles.header}>
        <div className={styles.headerCopy}>
          <h2 className={styles.title}>Contacts</h2>
          <p className={styles.subtitle}>
            Use predefined respondents from your lists or add them here. Assign each person to a
            Field Agent when ready — unassigned contacts are allowed.
          </p>
        </div>
        <div className={styles.actions}>
          <WuButton
            variant="secondary"
            disabled={projectContacts.length === 0 || agentOptions.length === 0}
            onClick={() => setAutoOpen(true)}
          >
            Auto-assign
          </WuButton>
          <WuButton
            variant="secondary"
            disabled={selected.length === 0}
            onClick={() => setAssignOpen(true)}
          >
            Assign
          </WuButton>
          <WuButton variant="secondary" onClick={() => setFromListOpen(true)}>
            Add from List
          </WuButton>
          <WuButton variant="primary" onClick={() => setAddOpen(true)}>
            Add Contact
          </WuButton>
        </div>
      </div>

      <div className={styles.summaryRow}>
        {(
          [
            { id: 'all', label: 'Total', value: counts.all },
            { id: 'assigned', label: 'Assigned', value: counts.assigned },
          ] as const
        ).map((card) => (
          <button
            key={card.id}
            type="button"
            className={`${styles.summaryCard} ${
              assignFilter === card.id ? styles.summaryCardActive : ''
            }`}
            onClick={() => setAssignFilter(card.id)}
          >
            <div className={styles.summaryValue}>{card.value}</div>
            <div className={styles.summaryLabel}>{card.label}</div>
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <WuInput
            variant="outlined"
            placeholder="Search name, phone, email, or field agent"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            Icon={<span className="wm-search" aria-hidden />}
            iconPosition="left"
          />
        </div>
        {selected.length > 0 ? (
          <p className={styles.selectionHint}>{selected.length} selected</p>
        ) : null}
      </div>

      {filtered.length === 0 && !search.trim() && assignFilter === 'all' ? (
        <EmptyState
          title="No predefined contacts on this project yet"
          description="Add from a contact list, or add a respondent. Assign to Field Agents now or later."
          action={
            <div className={styles.emptyActions}>
              <WuButton variant="secondary" onClick={() => setFromListOpen(true)}>
                Add from List
              </WuButton>
              <WuButton variant="primary" onClick={() => setAddOpen(true)}>
                Add Contact
              </WuButton>
            </div>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No contacts match these filters"
          description="Try a different search or clear the assignment filter."
          action={
            <WuButton
              variant="secondary"
              onClick={() => {
                setSearch('');
                setAssignFilter('all');
              }}
            >
              Clear filters
            </WuButton>
          }
        />
      ) : (
        <div className={styles.tableWrap}>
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
        </div>
      )}

      {addOpen ? (
        <WuModal
          open={addOpen}
          onOpenChange={setAddOpen}
          color="primary"
          size="lg"
          maxWidth={520}
        >
          <WuModalHeader>Add Contact</WuModalHeader>
          <WuModalContent>
            <WuFormGroup
              Label={
                <WuLabel>
                  Full name <span className={styles.required}>*</span>
                </WuLabel>
              }
              Input={
                <WuInput
                  variant="outlined"
                  placeholder="e.g. Maria Garcia"
                  value={manual.name}
                  onChange={(e) => setManual((m) => ({ ...m, name: e.target.value }))}
                />
              }
            />
            <WuFormGroup
              Label={<WuLabel>Phone</WuLabel>}
              Input={
                <WuInput
                  variant="outlined"
                  placeholder="+91 98765 43210"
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
                  placeholder="maria@example.com"
                  value={manual.email}
                  onChange={(e) => setManual((m) => ({ ...m, email: e.target.value }))}
                />
              }
            />
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton
              variant="primary"
              disabled={saving || !manual.name.trim()}
              onClick={saveManualContact}
            >
              {saving ? 'Adding…' : 'Add Contact'}
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      {fromListOpen ? (
        <WuModal
          open={fromListOpen}
          onOpenChange={setFromListOpen}
          color="primary"
          size="lg"
          maxWidth={640}
        >
          <WuModalHeader>Add from Contact List</WuModalHeader>
          <WuModalContent>
            {orgLists.length === 0 ? (
              <p className={styles.modalCopy}>
                No contact lists yet. Create one under Contacts in the sidebar, then come back here.
              </p>
            ) : (
              <div className={styles.fromListBody}>
                <WuSelect
                  data={listOptions}
                  accessorKey={{ value: 'value', label: 'label' }}
                  value={listOption}
                  onSelect={(option) => {
                    if (
                      option &&
                      typeof option === 'object' &&
                      !Array.isArray(option) &&
                      'value' in option
                    ) {
                      setListOption(option as ListOption);
                    }
                  }}
                  placeholder="Select contact list"
                />
                <div className={styles.listPickToolbar}>
                  <span className={styles.modalCopy}>
                    {loadingList
                      ? 'Loading contacts…'
                      : `${pickedListContactIds.length} of ${listContactsData.length} selected`}
                  </span>
                  <button
                    type="button"
                    className={styles.textBtn}
                    onClick={() =>
                      setPickedListContactIds(
                        pickedListContactIds.length === listContactsData.length
                          ? []
                          : listContactsData.map((c) => c.id),
                      )
                    }
                  >
                    {pickedListContactIds.length === listContactsData.length
                      ? 'Clear all'
                      : 'Select all'}
                  </button>
                </div>
                <div className={styles.listPick}>
                  {listContactsData.map((contact) => {
                    const checked = pickedListContactIds.includes(contact.id);
                    return (
                      <label key={contact.id} className={styles.checkRow}>
                        <WuCheckbox
                          checked={checked}
                          onChange={(next) => {
                            setPickedListContactIds((prev) =>
                              next
                                ? prev.includes(contact.id)
                                  ? prev
                                  : [...prev, contact.id]
                                : prev.filter((id) => id !== contact.id),
                            );
                          }}
                        />
                        <span className={styles.checkCopy}>
                          <span className={styles.checkName}>{contact.name}</span>
                          <span className={styles.checkMeta}>
                            {[contact.email, contact.phone].filter(Boolean).join(' · ') || '—'}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton
              variant="primary"
              disabled={!listOption || pickedListContactIds.length === 0}
              onClick={importFromList}
            >
              Add to Project
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      {assignOpen ? (
        <WuModal
          open={assignOpen}
          onOpenChange={setAssignOpen}
          color="primary"
          size="sm"
          maxWidth={480}
        >
          <WuModalHeader>Assign to Field Agent</WuModalHeader>
          <WuModalContent>
            <p className={styles.modalCopy}>
              {selected.length} contact{selected.length === 1 ? '' : 's'} selected
            </p>
            <WuSelect
              data={agentOptions}
              accessorKey={{ value: 'value', label: 'label' }}
              placeholder="Assign to field agent"
              value={
                agentOptions.find((o) => o.value === reassignAgentId) ??
                agentOptions[0] ??
                null
              }
              onSelect={(option) => {
                if (
                  option &&
                  typeof option === 'object' &&
                  !Array.isArray(option) &&
                  'value' in option
                ) {
                  const value = (option as AgentOption).value;
                  setReassignAgentId(value);
                }
              }}
            />
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton variant="primary" disabled={!reassignAgentId} onClick={saveAssign}>
              Save
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      {autoOpen ? (
        <WuModal
          open={autoOpen}
          onOpenChange={setAutoOpen}
          color="primary"
          size="sm"
          maxWidth={480}
        >
          <WuModalHeader>Auto-assign Contacts</WuModalHeader>
          <WuModalContent>
            <p className={styles.modalCopy}>
              Distribute{' '}
              {selected.length > 0
                ? `${selected.length} selected contact${selected.length === 1 ? '' : 's'}`
                : `all ${projectContacts.length} contact${projectContacts.length === 1 ? '' : 's'}`}
              evenly across {agentOptions.length} field agent
              {agentOptions.length === 1 ? '' : 's'} using round robin.
            </p>
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton variant="primary" onClick={runAutoAssign}>
              Auto-assign
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Remove contact"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name} from this project?`
            : 'Remove this contact from the project?'
        }
        confirmLabel="Remove"
        destructive
        onConfirm={deleteContact}
      />
    </div>
  );
}
