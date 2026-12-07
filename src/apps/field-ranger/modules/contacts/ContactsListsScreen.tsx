'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import { useFrPageClass } from '@field-ranger/hooks/useFrBodyClass';
import { formatRelativeTime } from '@field-ranger/lib/relativeTime';
import {
  deleteContactList,
  isApiError,
  listContactLists,
} from '@listenai-contacts/api';
import { contactCountLabel, listCountLabel } from '@listenai-contacts/lib/pluralize';
import type { ContactList } from '@listenai-contacts/types/models';

import {
  CreateContactListModal,
  type CreateContactsResult,
} from './CreateContactListModal';
import styles from './ContactsListsScreen.module.css';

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

type LoadState = 'loading' | 'ready' | 'error';

function withDefaultListFirst(items: ContactList[]): ContactList[] {
  return [...items].sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

function compareWithDefaultFirst(
  a: ContactList,
  b: ContactList,
  compare: (left: ContactList, right: ContactList) => number,
): number {
  if (a.isDefault || b.isDefault) return 0;
  return compare(a, b);
}

export function ContactsListsScreen() {
  useFrPageClass('fr-contacts-page');
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();

  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [lists, setLists] = useState<ContactList[]>([]);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContactList | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadLists = useCallback(async () => {
    setLoadState('loading');
    try {
      const data = await listContactLists('respondents');
      setLists(withDefaultListFirst(data));
      setLoadState('ready');
    } catch {
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  const openList = useCallback(
    (list: ContactList) => {
      navigate(`/contacts/${list.id}`);
    },
    [navigate],
  );

  const handleCreated = useCallback(
    (result: CreateContactsResult) => {
      const nextList =
        result.kind === 'contact'
          ? { ...result.list, contactCount: result.list.contactCount + 1 }
          : result.list;
      setLists((prev) =>
        withDefaultListFirst([nextList, ...prev.filter((item) => item.id !== nextList.id)]),
      );
      if (result.kind === 'contact') {
        showToast({ message: 'Contact added.', variant: 'success' });
        navigate(`/contacts/${nextList.id}`);
        return;
      }
      showToast({ message: 'Contact list created.', variant: 'success' });
      navigate(`/contacts/${nextList.id}`);
    },
    [navigate, showToast],
  );

  const handleDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteContactList(deleteTarget.id);
      setLists((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast({ message: 'Contact list deleted.', variant: 'success' });
      setDeleteTarget(null);
    } catch (error) {
      showToast({
        message: isApiError(error) ? error.message : 'Could not delete contact list.',
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, deleting, showToast]);

  const filteredLists = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matched = term
      ? lists.filter((list) =>
          [list.name, list.description, list.createdByName]
            .join(' ')
            .toLowerCase()
            .includes(term),
        )
      : lists;
    return withDefaultListFirst(matched);
  }, [lists, search]);

  const columns = useMemo(
    () =>
      [
        {
          id: 'name',
          accessorKey: 'name',
          header: 'List',
          enableSorting: true,
          sortingFn: (rowA, rowB) =>
            compareWithDefaultFirst(rowA.original, rowB.original, (a, b) =>
              a.name.localeCompare(b.name),
            ),
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 320,
          minSize: 220,
          cell: ({ row }) => {
            const list = row.original;
            return (
              <button type="button" className={styles.listCell} onClick={() => openList(list)}>
                <span className={styles.listNameRow}>
                  <span className={styles.listName}>{list.name}</span>
                  {list.isDefault ? <span className={styles.defaultBadge}>Default</span> : null}
                </span>
                {list.description ? (
                  <span className={styles.listDesc}>{list.description}</span>
                ) : null}
              </button>
            );
          },
        },
        {
          id: 'contactCount',
          accessorKey: 'contactCount',
          header: 'People',
          enableSorting: true,
          sortingFn: (rowA, rowB) =>
            compareWithDefaultFirst(
              rowA.original,
              rowB.original,
              (a, b) => a.contactCount - b.contactCount,
            ),
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 120,
          minSize: 100,
          cell: ({ row }) => (
            <span className={styles.metaCell}>{contactCountLabel(row.original.contactCount)}</span>
          ),
        },
        {
          id: 'updatedAt',
          accessorKey: 'updatedAt',
          header: 'Updated',
          enableSorting: true,
          sortingFn: (rowA, rowB) =>
            compareWithDefaultFirst(
              rowA.original,
              rowB.original,
              (a, b) =>
                new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
            ),
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 140,
          minSize: 120,
          cell: ({ row }) => (
            <span className={styles.metaMuted}>{formatRelativeTime(row.original.updatedAt)}</span>
          ),
        },
        {
          id: 'createdByName',
          accessorKey: 'createdByName',
          header: 'Created by',
          enableSorting: true,
          sortingFn: (rowA, rowB) =>
            compareWithDefaultFirst(rowA.original, rowB.original, (a, b) =>
              a.createdByName.localeCompare(b.createdByName),
            ),
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 150,
          minSize: 120,
          cell: ({ row }) => (
            <span className={styles.metaCell}>{row.original.createdByName}</span>
          ),
        },
        {
          id: 'actions',
          header: '',
          enableSorting: false,
          sticky: 'right' as const,
          cellAlign: 'right' as const,
          headerAlign: 'right' as const,
          size: 140,
          minSize: 120,
          cell: ({ row }) => {
            const list = row.original;
            return (
              <div className={styles.rowActions}>
                <button
                  type="button"
                  className={styles.rowActionBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    openList(list);
                  }}
                >
                  Open
                </button>
                {list.isDefault ? null : (
                  <button
                    type="button"
                    className={`${styles.rowActionBtn} ${styles.rowActionDanger}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget(list);
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            );
          },
        },
      ] as IWuTableColumnDef<ContactList>[],
    [openList],
  );

  if (loadState === 'loading') {
    return (
      <PageContainer>
        <div className={styles.pageHeader}>
          <SkeletonBar height={28} width="200px" />
          <div style={{ marginTop: 8 }}>
            <SkeletonBar height={16} width="420px" />
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <SkeletonBar height={280} />
        </div>
      </PageContainer>
    );
  }

  if (loadState === 'error') {
    return (
      <PageContainer>
        <div className={styles.pageHeader}>
          <div className={styles.pageHeaderText}>
            <h1 className={styles.pageTitle}>Contacts</h1>
            <p className={styles.pageSubtitle}>
              Use predefined contacts and assign them to field agents on Assigned projects.
            </p>
          </div>
        </div>
        <EmptyState
          title="Unable to load contact lists"
          description="Something went wrong. Try again."
          action={
            <WuButton variant="primary" onClick={() => void loadLists()}>
              Retry
            </WuButton>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderText}>
          <h1 className={styles.pageTitle}>Contacts</h1>
          <p className={styles.pageSubtitle}>
            Use predefined contacts and assign them to field agents on Assigned projects. New
            contacts land on Default unless you choose another list.
          </p>
        </div>
        <div className={styles.headerActions}>
          <WuButton
            variant="primary"
            Icon={<span className="wm-add" aria-hidden />}
            onClick={() => setCreateOpen(true)}
          >
            Create
          </WuButton>
        </div>
      </div>

      <div className={styles.listsSection}>
        <div className={styles.listsSectionHeader}>
          <div>
            <h2 className={styles.listsSectionTitle}>Contact lists</h2>
            <p className={styles.listsSectionSubtitle}>
              Organize predefined respondents, then assign them when you create or manage a project.
            </p>
          </div>
          <p className={styles.countLabel}>{listCountLabel(filteredLists.length)}</p>
        </div>

        <div className={styles.toolbar}>
          <div className={styles.searchWrap}>
            <WuInput
              variant="outlined"
              placeholder="Search lists by name or description…"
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

        {filteredLists.length === 0 ? (
          <EmptyState
            title={search ? 'No lists match your search.' : 'No contact lists yet'}
            description={
              search
                ? undefined
                : 'Create a list for predefined survey contacts, or add people to Default.'
            }
            action={
              search ? (
                <WuButton variant="secondary" onClick={() => setSearch('')}>
                  Clear search
                </WuButton>
              ) : (
                <WuButton
                  variant="primary"
                  Icon={<span className="wm-add" aria-hidden />}
                  onClick={() => setCreateOpen(true)}
                >
                  Create
                </WuButton>
              )
            }
          />
        ) : (
          <div className={styles.tableWrap}>
            <WuTable
              data={filteredLists as unknown[]}
              columns={columns as unknown as IWuTableColumnDef<unknown>[]}
              variant="unstyled"
              size="default"
              tableLayout="fixed"
              sort={{ enabled: true }}
            />
          </div>
        )}
      </div>

      <CreateContactListModal
        open={createOpen}
        lists={lists}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title="Delete contact list"
        description={
          deleteTarget
            ? `Delete “${deleteTarget.name}”? This removes the list and its contacts.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        destructive
        onConfirm={() => {
          void handleDelete();
        }}
      />
    </PageContainer>
  );
}
