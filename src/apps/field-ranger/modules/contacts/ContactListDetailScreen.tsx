'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { useFrPageClass } from '@field-ranger/hooks/useFrBodyClass';
import {
  deleteContact,
  getContactList,
  isApiError,
  listContacts,
} from '@listenai-contacts/api';
import { contactCountLabel } from '@listenai-contacts/lib/pluralize';
import type { Contact, ContactList, ContactStatus } from '@listenai-contacts/types/models';

import { AddContactModal } from './AddContactModal';
import { AssignListToProjectModal } from './AssignListToProjectModal';
import styles from './ContactListDetailScreen.module.css';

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
const WuCheckbox = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCheckbox })),
  { ssr: false },
);

type LoadState = 'loading' | 'ready' | 'error' | 'missing';

const STATUS_LABEL: Record<ContactStatus, string> = {
  active: 'Active',
  invalid: 'Invalid',
  bounced: 'Bounced',
  unsubscribed: 'Unsubscribed',
};

function statusClass(status: ContactStatus): string {
  switch (status) {
    case 'active':
      return styles.statusActive;
    case 'invalid':
      return styles.statusInvalid;
    case 'bounced':
      return styles.statusBounced;
    case 'unsubscribed':
      return styles.statusUnsubscribed;
    default:
      return '';
  }
}

export function ContactListDetailScreen() {
  useFrPageClass('fr-contacts-page');
  const navigate = useNavigate();
  const { listId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useWuShowToast();

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [list, setList] = useState<ContactList | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Contact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    if (!listId) {
      setLoadState('missing');
      return;
    }
    setLoadState('loading');
    try {
      const [listData, contactData] = await Promise.all([
        getContactList(listId),
        listContacts(listId),
      ]);
      setList(listData);
      setContacts(contactData);
      setLoadState('ready');
    } catch (error) {
      if (isApiError(error) && error.status === 404) {
        setLoadState('missing');
        return;
      }
      setLoadState('error');
    }
  }, [listId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (loadState !== 'ready' || !list) return;
    const intent = searchParams.get('intent');
    if (intent === 'manual') {
      setAddOpen(true);
      setSearchParams({}, { replace: true });
    } else if (intent === 'csv') {
      navigate(`/contacts/${list.id}/upload`, { replace: true });
    }
  }, [loadState, list, navigate, searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return contacts;
    return contacts.filter((contact) => {
      const haystack = [
        contact.name,
        contact.email,
        contact.phone ?? '',
        contact.company ?? '',
        contact.role ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [contacts, search]);

  const toggleSelected = useCallback((id: string, checked: boolean) => {
    setSelectedIds((prev) =>
      checked ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id),
    );
  }, []);

  const columns = useMemo(
    () =>
      [
        {
          id: 'select',
          header: '',
          enableSorting: false,
          size: 48,
          minSize: 48,
          maxSize: 48,
          cell: ({ row }) => (
            <WuCheckbox
              checked={selectedIds.includes(row.original.id)}
              onChange={(next) => toggleSelected(row.original.id, Boolean(next))}
            />
          ),
        },
        {
          id: 'name',
          accessorKey: 'name',
          header: 'Name',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 200,
          minSize: 160,
          cell: ({ row }) => {
            const contact = row.original;
            return (
              <div className={styles.nameCell}>
                <span className={styles.contactName}>{contact.name}</span>
                {contact.role ? <span className={styles.contactRole}>{contact.role}</span> : null}
              </div>
            );
          },
        },
        {
          id: 'email',
          accessorKey: 'email',
          header: 'Email',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 220,
          minSize: 160,
          cell: ({ row }) => <span className={styles.metaCell}>{row.original.email}</span>,
        },
        {
          id: 'phone',
          accessorKey: 'phone',
          header: 'Phone',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 140,
          minSize: 120,
          cell: ({ row }) => (
            <span className={styles.metaCell}>{row.original.phone || '—'}</span>
          ),
        },
        {
          id: 'status',
          accessorKey: 'status',
          header: 'Status',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 120,
          minSize: 100,
          cell: ({ row }) => (
            <span className={`${styles.statusChip} ${statusClass(row.original.status)}`}>
              {STATUS_LABEL[row.original.status]}
            </span>
          ),
        },
        {
          id: 'actions',
          header: '',
          enableSorting: false,
          sticky: 'right' as const,
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
          size: 160,
          minSize: 140,
          cell: ({ row }) => {
            const contact = row.original;
            return (
              <div className={styles.rowActions}>
                <button
                  type="button"
                  className={styles.rowActionBtn}
                  onClick={() => setEditTarget(contact)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className={`${styles.rowActionBtn} ${styles.rowActionDanger}`}
                  onClick={() => setDeleteTarget(contact)}
                >
                  Delete
                </button>
              </div>
            );
          },
        },
      ] as IWuTableColumnDef<Contact>[],
    [selectedIds, toggleSelected],
  );

  if (loadState === 'loading') {
    return (
      <PageContainer>
        <SkeletonBar height={20} width="140px" />
        <div style={{ marginTop: 12 }}>
          <SkeletonBar height={28} width="280px" />
        </div>
        <div style={{ marginTop: 8 }}>
          <SkeletonBar height={16} width="360px" />
        </div>
        <div style={{ marginTop: 20 }}>
          <SkeletonBar height={280} />
        </div>
      </PageContainer>
    );
  }

  if (loadState === 'missing' || !list) {
    return (
      <PageContainer>
        <EmptyState
          title="Contact list not found"
          description="It may have been deleted."
          action={
            <WuButton variant="primary" onClick={() => navigate('/contacts')}>
              Back to Lists
            </WuButton>
          }
        />
      </PageContainer>
    );
  }

  if (loadState === 'error') {
    return (
      <PageContainer>
        <EmptyState
          title="Unable to load this list"
          description="Something went wrong. Try again."
          action={
            <WuButton variant="primary" onClick={() => void load()}>
              Retry
            </WuButton>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className={styles.topRow}>
        <button type="button" className={styles.backLink} onClick={() => navigate('/contacts')}>
          ← Contacts
        </button>
      </div>

      <div className={styles.header}>
        <div className={styles.headerText}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{list.name}</h1>
            {list.isDefault ? <span className={styles.defaultBadge}>Default</span> : null}
          </div>
          <p className={styles.meta}>{contactCountLabel(list.contactCount)}</p>
          {list.description ? <p className={styles.description}>{list.description}</p> : null}
        </div>
        <div className={styles.actions}>
          <WuButton
            variant="secondary"
            disabled={contacts.length === 0}
            onClick={() => setAssignOpen(true)}
          >
            {selectedIds.length > 0
              ? `Assign ${selectedIds.length} to Project`
              : 'Assign to Project'}
          </WuButton>
          <WuButton
            variant="primary"
            Icon={<span className="wm-person-add" aria-hidden />}
            onClick={() => {
              setEditTarget(null);
              setAddOpen(true);
            }}
          >
            Add contact
          </WuButton>
        </div>
      </div>

      {contacts.length === 0 ? (
        <EmptyState
          title="No contacts yet"
          description="Add predefined contacts, then assign them to field agents on an Assigned project."
          action={
            <WuButton
              variant="primary"
              onClick={() => {
                setEditTarget(null);
                setAddOpen(true);
              }}
            >
              Add contact
            </WuButton>
          }
        />
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.searchWrap}>
              <WuInput
                variant="outlined"
                placeholder="Search by name, email, phone, or company…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                Icon={<span className="wm-search" aria-hidden />}
                iconPosition="left"
              />
              {search ? (
                <button
                  type="button"
                  className={styles.searchClear}
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                >
                  <span className="wm-close" aria-hidden />
                </button>
              ) : null}
            </div>
          </div>

          <div className={styles.tableWrap}>
            <WuTable
              data={filtered as unknown[]}
              columns={columns as unknown as IWuTableColumnDef<unknown>[]}
              variant="unstyled"
              size="default"
              tableLayout="fixed"
              sort={{ enabled: true }}
              NoDataContent={<EmptyState title="No contacts match your search." />}
            />
          </div>
        </>
      )}

      <AddContactModal
        open={addOpen || editTarget !== null}
        listId={list.id}
        contact={editTarget}
        onOpenChange={(open) => {
          if (!open) {
            setAddOpen(false);
            setEditTarget(null);
          }
        }}
        onSaved={(saved) => {
          setContacts((prev) => {
            const exists = prev.some((item) => item.id === saved.id);
            return exists
              ? prev.map((item) => (item.id === saved.id ? saved : item))
              : [saved, ...prev];
          });
          setList((prev) =>
            prev
              ? {
                  ...prev,
                  contactCount: editTarget
                    ? prev.contactCount
                    : prev.contactCount + 1,
                  updatedAt: new Date().toISOString(),
                }
              : prev,
          );
          showToast({
            message: editTarget ? 'Contact updated.' : 'Contact saved.',
            variant: 'success',
          });
        }}
      />

      <AssignListToProjectModal
        open={assignOpen}
        list={list}
        contacts={contacts}
        selectedContactIds={selectedIds}
        onOpenChange={setAssignOpen}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete contact"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name} from this list?`
            : 'Remove this contact from the list?'
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          void deleteContact(list.id, deleteTarget.id)
            .then(() => {
              setContacts((prev) => prev.filter((item) => item.id !== deleteTarget.id));
              setList((prev) =>
                prev
                  ? {
                      ...prev,
                      contactCount: Math.max(0, prev.contactCount - 1),
                      updatedAt: new Date().toISOString(),
                    }
                  : prev,
              );
              showToast({ message: 'Contact deleted.', variant: 'success' });
            })
            .catch((error) => {
              showToast({
                message: isApiError(error) ? error.message : 'Could not delete contact.',
                variant: 'error',
              });
            });
        }}
      />
    </PageContainer>
  );
}
