'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { generateContactId } from '@field-ranger/data/mock-store';
import type { Agent, WizardContactDraft } from '@field-ranger/types/models';
import { useWickUILib } from '@/components/ui/useWickUILib';
import { listContactLists, listContacts } from '@listenai-contacts/api';
import type { Contact, ContactList } from '@listenai-contacts/types/models';

import styles from './WizardContactsStep.module.css';

type ListOption = { value: string; label: string };
type AgentOption = { value: string; label: string };

interface WizardContactsStepProps {
  collectionMode: 'OPEN' | 'ASSIGNED';
  contacts: WizardContactDraft[];
  selectedAgents: Agent[];
  onChange: (contacts: WizardContactDraft[]) => void;
}

export function WizardContactsStep({
  collectionMode,
  contacts,
  selectedAgents,
  onChange,
}: WizardContactsStepProps) {
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const wick = useWickUILib();
  const [fromListOpen, setFromListOpen] = useState(false);
  const [orgLists, setOrgLists] = useState<ContactList[]>([]);
  const [listOption, setListOption] = useState<ListOption | null>(null);
  const [listContactsData, setListContactsData] = useState<Contact[]>([]);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WizardContactDraft | null>(null);

  const agentOptions = useMemo<AgentOption[]>(
    () => [
      { value: '', label: 'Unassigned' },
      ...selectedAgents.map((agent) => ({ value: agent.id, label: agent.name })),
    ],
    [selectedAgents],
  );

  const assignedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    selectedAgents.forEach((agent) => {
      counts[agent.id] = 0;
    });
    contacts.forEach((contact) => {
      if (contact.assignedAgentId && counts[contact.assignedAgentId] !== undefined) {
        counts[contact.assignedAgentId] += 1;
      }
    });
    return counts;
  }, [contacts, selectedAgents]);

  const unassignedCount = useMemo(
    () => contacts.filter((contact) => !contact.assignedAgentId).length,
    [contacts],
  );

  const listOptions = useMemo(
    () =>
      orgLists.map((list) => ({
        value: list.id,
        label: `${list.name}${list.isDefault ? ' (default)' : ''} (${list.contactCount})`,
      })),
    [orgLists],
  );

  useEffect(() => {
    if (!fromListOpen) return;
    void listContactLists('respondents').then((lists) => {
      setOrgLists(lists);
      const first = lists[0];
      setListOption(
        first
          ? {
              value: first.id,
              label: `${first.name}${first.isDefault ? ' (default)' : ''} (${first.contactCount})`,
            }
          : null,
      );
    });
  }, [fromListOpen]);

  useEffect(() => {
    if (!fromListOpen || !listOption) {
      setListContactsData([]);
      setPickedIds([]);
      return;
    }
    setLoadingList(true);
    void listContacts(listOption.value)
      .then((rows) => {
        setListContactsData(rows);
        setPickedIds(rows.map((row) => row.id));
      })
      .finally(() => setLoadingList(false));
  }, [fromListOpen, listOption]);

  const contactsRef = useRef(contacts);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    contactsRef.current = contacts;
    onChangeRef.current = onChange;
  }, [contacts, onChange]);

  const setAgentForContact = useCallback((contactId: string, agentId: string) => {
    onChangeRef.current(
      contactsRef.current.map((contact) =>
        contact.id === contactId
          ? { ...contact, assignedAgentId: agentId || null }
          : contact,
      ),
    );
  }, []);

  const autoAssign = useCallback(() => {
    if (selectedAgents.length === 0) {
      showToast({ message: 'Add Field Agents in the Field Team step first.', variant: 'info' });
      return;
    }
    if (contacts.length === 0) {
      showToast({ message: 'Add contacts from Contacts first.', variant: 'info' });
      return;
    }

    const loads = selectedAgents.map((agent) => ({
      id: agent.id,
      count: assignedCounts[agent.id] ?? 0,
    }));

    const next = contacts.map((contact) => {
      if (contact.assignedAgentId) return contact;
      loads.sort((a, b) => a.count - b.count);
      const target = loads[0];
      target.count += 1;
      return { ...contact, assignedAgentId: target.id };
    });

    onChange(next);
    showToast({ message: 'Contacts auto-assigned across Field Agents.', variant: 'success' });
  }, [assignedCounts, contacts, onChange, selectedAgents, showToast]);

  const importFromList = () => {
    if (!listOption) return;
    const list = orgLists.find((item) => item.id === listOption.value);
    const existingKeys = new Set(
      contacts.map(
        (contact) =>
          `${(contact.email ?? '').toLowerCase()}|${contact.phone.replace(/\D/g, '')}|${contact.name.toLowerCase()}`,
      ),
    );

    const added: WizardContactDraft[] = [];
    listContactsData.forEach((contact) => {
      if (!pickedIds.includes(contact.id)) return;
      const key = `${contact.email.toLowerCase()}|${contact.phone.replace(/\D/g, '')}|${contact.name.toLowerCase()}`;
      if (existingKeys.has(key)) return;
      existingKeys.add(key);
      added.push({
        id: generateContactId(),
        name: contact.name,
        phone: contact.phone || '',
        email: contact.email || null,
        assignedAgentId: null,
      });
    });

    if (added.length === 0) {
      showToast({
        message:
          pickedIds.length === 0
            ? 'Select at least one contact.'
            : 'Selected contacts are already on this project.',
        variant: 'info',
      });
      return;
    }

    onChange([...contacts, ...added]);
    setFromListOpen(false);
    showToast({
      message: `Added ${added.length} contact${added.length === 1 ? '' : 's'}${
        list ? ` from ${list.name}` : ''
      }. Assign Field Agents when ready.`,
      variant: 'success',
    });
  };

  const columns = useMemo(() => {
    if (!wick) return [] as IWuTableColumnDef<WizardContactDraft>[];
    const { WuButton, WuChip, WuSelect, WuSubtext, WuText } = wick;

    return [
      {
        id: 'name',
        accessorKey: 'name',
        header: 'Name',
        enableSorting: true,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 200,
        minSize: 140,
        cell: ({ row }) => {
          const contact = row.original;
          const unassigned = !contact.assignedAgentId;
          return (
            <div className={styles.nameCell}>
              <WuText size="sm" as="span" className={styles.contactName}>
                {contact.name}
              </WuText>
              {unassigned ? (
                <WuChip size="sm" shape="rounded" color="warning" variant="primary">
                  Unassigned
                </WuChip>
              ) : null}
            </div>
          );
        },
      },
      {
        id: 'phone',
        header: 'Phone',
        enableSorting: false,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 130,
        minSize: 110,
        cell: ({ row }) => (
          <WuSubtext size="sm" as="span" className={styles.metaCell}>
            {row.original.phone || '—'}
          </WuSubtext>
        ),
      },
      {
        id: 'email',
        header: 'Email',
        enableSorting: false,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 180,
        minSize: 140,
        cell: ({ row }) => (
          <WuSubtext size="sm" as="span" className={styles.metaCell}>
            {row.original.email ?? '—'}
          </WuSubtext>
        ),
      },
      {
        id: 'agent',
        header: 'Assigned Agent',
        enableSorting: false,
        cellAlign: 'left' as const,
        headerAlign: 'left' as const,
        size: 180,
        minSize: 150,
        cell: ({ row }) => {
          const contact = row.original;
          const value =
            agentOptions.find((option) => option.value === (contact.assignedAgentId ?? '')) ??
            agentOptions[0];
          return (
            <div className={styles.agentSelect}>
              <WuSelect
                data={agentOptions}
                accessorKey={{ value: 'value', label: 'label' }}
                value={value}
                onSelect={(option) => {
                  if (
                    option &&
                    typeof option === 'object' &&
                    !Array.isArray(option) &&
                    'value' in option
                  ) {
                    setAgentForContact(contact.id, (option as AgentOption).value);
                  }
                }}
                placeholder="Unassigned"
              />
            </div>
          );
        },
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        sticky: 'right' as const,
        cellAlign: 'right' as const,
        headerAlign: 'right' as const,
        size: 56,
        minSize: 56,
        maxSize: 56,
        cell: ({ row }) => (
          <WuButton
            iconOnly
            size="sm"
            variant="secondary"
            color="error"
            aria-label={`Remove ${row.original.name}`}
            title="Remove"
            onClick={() => setDeleteTarget(row.original)}
            Icon={<span className="wm-delete" aria-hidden />}
          />
        ),
      },
    ] as IWuTableColumnDef<WizardContactDraft>[];
  }, [agentOptions, setAgentForContact, wick]);

  if (collectionMode === 'OPEN') {
    return (
      <div className={styles.wrap}>
        <EmptyState
          title="Contacts not used"
          description="Open / Intercept projects interview anyone in the field. Switch to Assigned in Basic Details to use predefined contacts."
        />
      </div>
    );
  }

  if (!wick) {
    return (
      <div className={styles.wrap}>
        <SkeletonBar height={36} width="240px" />
        <SkeletonBar height={220} />
      </div>
    );
  }

  const {
    WuButton,
    WuCheckbox,
    WuModal,
    WuModalClose,
    WuModalContent,
    WuModalFooter,
    WuModalHeader,
    WuSelect,
    WuSubtext,
    WuTable,
    WuText,
  } = wick;

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <WuSubtext size="sm" as="p" className={styles.listCount}>
            {contacts.length} contact{contacts.length === 1 ? '' : 's'}
            {unassignedCount > 0 ? ` · ${unassignedCount} unassigned` : ''}
          </WuSubtext>
        </div>
        <div className={styles.toolbarRight}>
          <WuButton
            variant="link"
            disabled={contacts.length === 0 || selectedAgents.length === 0}
            onClick={autoAssign}
          >
            Auto-assign
          </WuButton>
          <WuButton variant="link" onClick={() => navigate('/contacts')}>
            Manage Contacts
          </WuButton>
          <WuButton
            variant="primary"
            Icon={<span className="wm-contacts" aria-hidden />}
            onClick={() => setFromListOpen(true)}
          >
            Add from Contacts
          </WuButton>
        </div>
      </div>

      {contacts.length === 0 ? (
        <EmptyState
          title="No contacts on this project yet"
          description="Add people from your Contacts lists, then assign them to Field Agents. Unassigned contacts are allowed."
          action={
            <div className={styles.emptyActions}>
              <WuButton variant="secondary" onClick={() => navigate('/contacts')}>
                Manage Contacts
              </WuButton>
              <WuButton
                variant="primary"
                Icon={<span className="wm-contacts" aria-hidden />}
                onClick={() => setFromListOpen(true)}
              >
                Add from Contacts
              </WuButton>
            </div>
          }
        />
      ) : (
        <>
          {unassignedCount > 0 ? (
            <WuSubtext size="sm" as="p" className={styles.helperText} role="status">
              {unassignedCount} contact{unassignedCount === 1 ? '' : 's'} still unassigned. Assign
              now or continue and finish later.
            </WuSubtext>
          ) : null}
          <div className={styles.tableWrap}>
            <WuTable
              data={contacts as unknown[]}
              columns={columns as unknown as IWuTableColumnDef<unknown>[]}
              variant="unstyled"
              size="default"
              tableLayout="fixed"
              sort={{ enabled: true }}
            />
          </div>
        </>
      )}

      {fromListOpen ? (
        <WuModal
          open={fromListOpen}
          onOpenChange={setFromListOpen}
          color="primary"
          size="lg"
          maxWidth={640}
        >
          <WuModalHeader>Add from Contacts</WuModalHeader>
          <WuModalContent>
            {orgLists.length === 0 ? (
              <div className={styles.fromListEmpty}>
                <WuSubtext size="sm" as="p" className={styles.modalCopy}>
                  No contact lists yet. Create lists and add people on the Contacts page, then come
                  back here.
                </WuSubtext>
                <WuButton variant="primary" onClick={() => navigate('/contacts')}>
                  Manage Contacts
                </WuButton>
              </div>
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
                  <WuSubtext size="sm" as="span" className={styles.modalCopy}>
                    {loadingList
                      ? 'Loading contacts…'
                      : `${pickedIds.length} of ${listContactsData.length} selected`}
                  </WuSubtext>
                  <WuButton
                    variant="link"
                    size="sm"
                    onClick={() =>
                      setPickedIds(
                        pickedIds.length === listContactsData.length
                          ? []
                          : listContactsData.map((contact) => contact.id),
                      )
                    }
                  >
                    {pickedIds.length === listContactsData.length ? 'Clear all' : 'Select all'}
                  </WuButton>
                </div>
                <div className={styles.listPick}>
                  {listContactsData.map((contact) => {
                    const checked = pickedIds.includes(contact.id);
                    return (
                      <label key={contact.id} className={styles.checkRow}>
                        <WuCheckbox
                          checked={checked}
                          onChange={(next) => {
                            setPickedIds((prev) =>
                              next
                                ? prev.includes(contact.id)
                                  ? prev
                                  : [...prev, contact.id]
                                : prev.filter((id) => id !== contact.id),
                            );
                          }}
                        />
                        <span className={styles.checkCopy}>
                          <WuText size="sm" as="span" className={styles.checkName}>
                            {contact.name}
                          </WuText>
                          <WuSubtext size="sm" as="span" className={styles.checkMeta}>
                            {[contact.email, contact.phone].filter(Boolean).join(' · ') || '—'}
                          </WuSubtext>
                        </span>
                      </label>
                    );
                  })}
                  {!loadingList && listContactsData.length === 0 ? (
                    <WuSubtext size="sm" as="p" className={styles.modalCopy}>
                      This list has no people yet.
                    </WuSubtext>
                  ) : null}
                </div>
              </div>
            )}
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton
              variant="primary"
              disabled={!listOption || pickedIds.length === 0}
              onClick={importFromList}
            >
              Add to project
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Remove contact"
        description={
          deleteTarget ? `${deleteTarget.name} will be removed from this project.` : ''
        }
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          onChange(contacts.filter((contact) => contact.id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
