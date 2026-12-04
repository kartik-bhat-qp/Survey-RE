'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { useWickUILib, type WickUILib } from '@/components/ui/useWickUILib';
import type { CommunityListItem } from '@/data/mock-communities';
import {
  MEMBER_PROFILE_LOGS,
  MEMBER_SCHEDULERS,
  MEMBER_SOURCES,
  MEMBER_STATUSES,
  MOCK_COMMUNITY_MEMBERS,
  formatMemberDate,
  formatMemberDateTime,
  type CommunityMember,
  type MemberScheduler,
  type MemberSource,
  type MemberStatus,
} from '@/data/mock-community-members';
import styles from './CommunityMembers.module.css';

const WuTooltip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTooltip })),
  { ssr: false },
);

const NAV = [
  { id: 'list', label: 'Members list' },
  { id: 'management', label: 'Member management' },
  { id: 'status', label: 'Update status' },
  { id: 'logs', label: 'Profile Logs' },
  { id: 'schedulers', label: 'Schedulers' },
  { id: 'recycle', label: 'Recycle bin' },
] as const;

type MemberView = (typeof NAV)[number]['id'];

interface MemberRecord extends CommunityMember {
  deletedAt: string | null;
}

interface MemberDraft {
  email: string;
  name: string;
  username: string;
  source: MemberSource;
  status: MemberStatus;
}

type ConfirmState =
  | { type: 'recycle'; ids: string[] }
  | { type: 'purge'; id: string }
  | null;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emptyDraft(): MemberDraft {
  return {
    email: '',
    name: '',
    username: '',
    source: 'Upload',
    status: 'New',
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function nowStamp(): string {
  const now = new Date();
  return `${todayIso()}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function memberLabel(member: CommunityMember): string {
  return member.name.trim() || member.email;
}

function countLabel(count: number, noun: string): string {
  return `${count.toLocaleString('en-US')} ${noun}${count === 1 ? '' : 's'}`;
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function nextMemberId(members: MemberRecord[]): string {
  const max = members.reduce((highest, member) => Math.max(highest, Number(member.id) || 0), 0);
  return String(max + 1);
}

function toggleValue<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function CommunityMembers({ community }: { community: CommunityListItem }) {
  const { showToast } = useWuShowToast();
  const wick = useWickUILib();
  const filterRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<MemberView>('list');
  const [members, setMembers] = useState<MemberRecord[]>(() =>
    community.members === 0
      ? []
      : MOCK_COMMUNITY_MEMBERS.map((member) => ({ ...member, deletedAt: null })),
  );
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<MemberStatus[]>([...MEMBER_STATUSES]);
  const [sourceFilter, setSourceFilter] = useState<MemberSource[]>([...MEMBER_SOURCES]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<MemberDraft>(emptyDraft);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [statusChoice, setStatusChoice] = useState<MemberStatus>('Verified');
  const [schedulers, setSchedulers] = useState<MemberScheduler[]>(() =>
    MEMBER_SCHEDULERS.map((item) => ({ ...item })),
  );

  useEffect(() => {
    if (!filterOpen) return;
    function onPointer(event: MouseEvent): void {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setFilterOpen(false);
      }
    }
    function onKey(event: KeyboardEvent): void {
      if (event.key === 'Escape') setFilterOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [filterOpen]);

  useEffect(() => {
    if (detailId && !members.some((member) => member.id === detailId)) {
      setDetailId(null);
    }
  }, [detailId, members]);

  const activeMembers = useMemo(
    () => members.filter((member) => member.deletedAt === null),
    [members],
  );
  const deletedMembers = useMemo(
    () => members.filter((member) => member.deletedAt !== null),
    [members],
  );
  const query = search.trim().toLowerCase();
  const visibleMembers = useMemo(() => {
    return activeMembers.filter((member) => {
      if (!statusFilter.includes(member.status)) return false;
      if (!sourceFilter.includes(member.source)) return false;
      if (!query) return true;
      return [member.id, member.email, member.name, member.username].some((value) =>
        value.toLowerCase().includes(query),
      );
    });
  }, [activeMembers, statusFilter, sourceFilter, query]);

  const selectedActive = activeMembers.filter((member) => selected.has(member.id));
  const facetActive =
    statusFilter.length !== MEMBER_STATUSES.length || sourceFilter.length !== MEMBER_SOURCES.length;
  const allVisibleSelected =
    visibleMembers.length > 0 && visibleMembers.every((member) => selected.has(member.id));
  const someVisibleSelected = visibleMembers.some((member) => selected.has(member.id));
  const detailMember = detailId
    ? members.find((member) => member.id === detailId) ?? null
    : null;

  function showView(next: MemberView): void {
    setView(next);
    setFilterOpen(false);
  }

  function toggleMember(id: string): void {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleVisible(): void {
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) {
        visibleMembers.forEach((member) => next.delete(member.id));
      } else {
        visibleMembers.forEach((member) => next.add(member.id));
      }
      return next;
    });
  }

  function clearFilters(): void {
    setSearch('');
    setStatusFilter([...MEMBER_STATUSES]);
    setSourceFilter([...MEMBER_SOURCES]);
  }

  function requireSelection(): MemberRecord[] | null {
    if (selectedActive.length === 0) {
      showToast({ message: 'Select members on the members list first', variant: 'info' });
      return null;
    }
    return selectedActive;
  }

  function patchMembers(ids: string[], update: (member: MemberRecord) => MemberRecord): void {
    const idSet = new Set(ids);
    setMembers((current) => current.map((member) => (idSet.has(member.id) ? update(member) : member)));
  }

  function verifyMembers(targets: MemberRecord[]): void {
    const pending = targets.filter((member) => member.status !== 'Verified');
    if (pending.length === 0) {
      showToast({ message: 'Selected members are already verified', variant: 'info' });
      return;
    }
    patchMembers(pending.map((member) => member.id), (member) => ({ ...member, status: 'Verified' }));
    showToast({ message: `Verified ${countLabel(pending.length, 'member')}`, variant: 'success' });
  }

  function approveMembers(targets: MemberRecord[]): void {
    const pending = targets.filter((member) => member.status === 'Pending Moderator Approval');
    if (pending.length === 0) {
      showToast({ message: 'No selected members are pending approval', variant: 'info' });
      return;
    }
    patchMembers(pending.map((member) => member.id), (member) => ({ ...member, status: 'Verified' }));
    showToast({ message: `Approved ${countLabel(pending.length, 'member')}`, variant: 'success' });
  }

  function moveToRecycle(ids: string[]): void {
    const stamp = nowStamp();
    patchMembers(ids, (member) => ({ ...member, deletedAt: stamp }));
    setSelected((current) => {
      const next = new Set(current);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    setDetailId(null);
    showToast({
      message: `Moved ${countLabel(ids.length, 'member')} to the recycle bin`,
      variant: 'success',
    });
  }

  function applyStatus(): void {
    const targets = requireSelection();
    if (!targets) return;
    const changing = targets.filter((member) => member.status !== statusChoice);
    if (changing.length === 0) {
      showToast({ message: 'Selected members already have this status', variant: 'info' });
      return;
    }
    patchMembers(changing.map((member) => member.id), (member) => ({
      ...member,
      status: statusChoice,
    }));
    showToast({
      message: `Updated status for ${countLabel(changing.length, 'member')}`,
      variant: 'success',
    });
  }

  function exportMembers(): void {
    if (visibleMembers.length === 0) {
      showToast({ message: 'Nothing to export', variant: 'error' });
      return;
    }
    const header = [
      'MemberID',
      'Email address',
      'Name',
      'Username',
      'Registered on',
      'Source',
      'Status',
    ];
    const lines = visibleMembers.map((member) => [
      member.id,
      member.email,
      member.name,
      member.username,
      formatMemberDate(member.registeredOn),
      member.source,
      member.status,
    ]);
    const csv = [header, ...lines].map((columns) => columns.map(escapeCsv).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${community.name.replace(/\s+/g, '-').toLowerCase()}-members.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast({
      message: `Exported ${countLabel(visibleMembers.length, 'member')}`,
      variant: 'success',
    });
  }

  function openEmail(): void {
    if (selectedActive.length === 0) {
      showToast({ message: 'Select members to email', variant: 'info' });
      return;
    }
    setEmailSubject('');
    setEmailBody('');
    setEmailOpen(true);
  }

  function sendEmail(): void {
    if (!emailSubject.trim()) {
      showToast({ message: 'Enter a subject', variant: 'error' });
      return;
    }
    showToast({
      message: `Email sent to ${countLabel(selectedActive.length, 'member')}`,
      variant: 'success',
    });
    setEmailOpen(false);
  }

  function sendOptIn(): void {
    const pool = selectedActive.length > 0 ? selectedActive : activeMembers;
    const targets = pool.filter((member) => member.status === 'New');
    if (targets.length === 0) {
      showToast({
        message:
          selectedActive.length > 0
            ? 'Selected members are not waiting for opt-in'
            : 'No new members to remind',
        variant: 'info',
      });
      return;
    }
    showToast({
      message: `Double opt-in reminder sent to ${countLabel(targets.length, 'member')}`,
      variant: 'success',
    });
  }

  function openAdd(): void {
    setDraft(emptyDraft());
    setAddOpen(true);
  }

  function saveMember(): void {
    const email = draft.email.trim();
    if (!EMAIL_PATTERN.test(email)) {
      showToast({ message: 'Enter a valid email address', variant: 'error' });
      return;
    }
    const member: MemberRecord = {
      id: nextMemberId(members),
      email,
      name: draft.name.trim(),
      username: draft.username.trim(),
      registeredOn: todayIso(),
      source: draft.source,
      status: draft.status,
      deletedAt: null,
    };
    setMembers((current) => [member, ...current]);
    setSearch('');
    setStatusFilter((current) =>
      current.includes(member.status) ? current : [...current, member.status],
    );
    setSourceFilter((current) =>
      current.includes(member.source) ? current : [...current, member.source],
    );
    setAddOpen(false);
    showView('list');
    showToast({ message: `Added ${email}`, variant: 'success' });
  }

  function restoreMember(member: MemberRecord): void {
    patchMembers([member.id], (item) => ({ ...item, deletedAt: null }));
    showToast({ message: `Restored ${memberLabel(member)}`, variant: 'success' });
  }

  function confirmAction(): void {
    if (!confirm) return;
    if (confirm.type === 'recycle') {
      moveToRecycle(confirm.ids);
      return;
    }
    const member = members.find((item) => item.id === confirm.id);
    setMembers((current) => current.filter((item) => item.id !== confirm.id));
    setDetailId(null);
    showToast({
      message: member ? `Deleted ${memberLabel(member)}` : 'Member deleted',
      variant: 'success',
    });
  }

  function askRecycle(ids: string[]): void {
    if (ids.length === 0) {
      showToast({ message: 'Select members on the members list first', variant: 'info' });
      return;
    }
    setConfirm({ type: 'recycle', ids });
  }

  function runScheduler(item: MemberScheduler): void {
    showToast({ message: `Ran “${item.name}”`, variant: 'success' });
  }

  function toggleScheduler(item: MemberScheduler): void {
    setSchedulers((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, active: !entry.active } : entry)),
    );
    showToast({
      message: item.active ? `Paused “${item.name}”` : `Resumed “${item.name}”`,
      variant: 'success',
    });
  }

  const confirmMember =
    confirm?.type === 'purge' ? members.find((member) => member.id === confirm.id) : null;
  const confirmCount = confirm?.type === 'recycle' ? confirm.ids.length : 0;

  return (
    <div className={styles.shell}>
      <nav className={styles.sidebar} aria-label="Members">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? styles.navOn : styles.navItem}
            aria-current={view === item.id ? 'page' : undefined}
            onClick={() => showView(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className={styles.main}>
        {view === 'list' ? (
          <div className={styles.list}>
            <div className={styles.listHead}>
              <div className={styles.header}>
                <h2 className={styles.heading}>
                  Members
                  <WuTooltip
                    content="Search, filter, and manage people in this community."
                    position="top"
                  >
                    <button type="button" className={styles.help} aria-label="About members">
                      <span className="wm-help" aria-hidden />
                    </button>
                  </WuTooltip>
                </h2>
                <div className={styles.headerActions}>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label="Export members"
                    onClick={exportMembers}
                  >
                    <span className="wm-table-chart" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label="Email members"
                    onClick={openEmail}
                  >
                    <span className="wm-mail" aria-hidden />
                  </button>
                  <button type="button" className={styles.outlineButton} onClick={sendOptIn}>
                    <span className="wm-mail" aria-hidden />
                    Double opt-in reminder
                  </button>
                  <button type="button" className={styles.addButton} onClick={openAdd}>
                    <span className="wm-add" aria-hidden />
                    Add members
                  </button>
                </div>
              </div>
              <div className={styles.tools}>
                <div className={styles.toolsLeft}>
                  <label className={styles.search}>
                    <span className="wm-search" aria-hidden />
                    <input
                      type="search"
                      value={search}
                      placeholder="Search members..."
                      aria-label="Search members"
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </label>
                  <div className={styles.filterAnchor} ref={filterRef}>
                    <button
                      type="button"
                      className={facetActive ? styles.filterOn : styles.filterButton}
                      aria-label="Filter members"
                      aria-expanded={filterOpen}
                      onClick={() => setFilterOpen((open) => !open)}
                    >
                      <span className="wm-filter-alt" aria-hidden />
                    </button>
                    {filterOpen ? (
                      <div className={styles.popover} role="dialog" aria-label="Filter members">
                        <div className={styles.popoverGroup}>
                          <h3>Status</h3>
                          {MEMBER_STATUSES.map((status) => (
                            <label key={status}>
                              <input
                                type="checkbox"
                                checked={statusFilter.includes(status)}
                                onChange={() =>
                                  setStatusFilter((current) => toggleValue(current, status))
                                }
                              />
                              {status}
                            </label>
                          ))}
                        </div>
                        <div className={styles.popoverGroup}>
                          <h3>Source</h3>
                          {MEMBER_SOURCES.map((source) => (
                            <label key={source}>
                              <input
                                type="checkbox"
                                checked={sourceFilter.includes(source)}
                                onChange={() =>
                                  setSourceFilter((current) => toggleValue(current, source))
                                }
                              />
                              {source}
                            </label>
                          ))}
                        </div>
                        <div className={styles.popoverFooter}>
                          <button type="button" className={styles.clear} onClick={clearFilters}>
                            Reset
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
                <p className={styles.count}>
                  {selectedActive.length > 0 ? (
                    <button type="button" className={styles.clear} onClick={() => setSelected(new Set())}>
                      Clear {selectedActive.length.toLocaleString('en-US')} selected
                    </button>
                  ) : null}
                  {countLabel(visibleMembers.length, 'member')}
                </p>
              </div>
            </div>

            {visibleMembers.length === 0 ? (
              <EmptyState
                icon="wm-group"
                title={activeMembers.length === 0 ? 'No members yet' : 'No members found'}
                description={
                  activeMembers.length === 0
                    ? 'Add members to start inviting them to surveys.'
                    : 'Try a different name, email, or member ID.'
                }
                action={
                  activeMembers.length === 0 ? (
                    <button type="button" className={styles.addButton} onClick={openAdd}>
                      <span className="wm-add" aria-hidden />
                      Add members
                    </button>
                  ) : (
                    <button type="button" className={styles.clear} onClick={clearFilters}>
                      Clear filters
                    </button>
                  )
                }
              />
            ) : (
              <div className={styles.tableScroll}>
                <table className={`${styles.table} ${styles.membersTable} ${styles.sticky}`}>
                  <caption className={styles.caption}>Members</caption>
                  <thead>
                    <tr>
                      <th className={styles.check}>
                        <SelectAllCheckbox
                          checked={allVisibleSelected}
                          indeterminate={someVisibleSelected && !allVisibleSelected}
                          onChange={toggleVisible}
                        />
                      </th>
                      <th>MemberID</th>
                      <th>Email address</th>
                      <th>Name</th>
                      <th>Username</th>
                      <th>Registered on</th>
                      <th>Source</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleMembers.map((member) => (
                      <tr key={member.id}>
                        <td className={styles.check}>
                          <input
                            type="checkbox"
                            checked={selected.has(member.id)}
                            aria-label={`Select ${member.email}`}
                            onChange={() => toggleMember(member.id)}
                          />
                        </td>
                        <td>{member.id}</td>
                        <td>
                          <button
                            type="button"
                            className={styles.email}
                            onClick={() => setDetailId(member.id)}
                          >
                            {member.email}
                          </button>
                        </td>
                        <td>
                          <span className={styles.clip} title={member.name}>
                            {member.name}
                          </span>
                        </td>
                        <td>
                          <span className={styles.clip} title={member.username}>
                            {member.username}
                          </span>
                        </td>
                        <td>{formatMemberDate(member.registeredOn)}</td>
                        <td>{member.source}</td>
                        <td>{member.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}

        {view === 'management' ? (
          <section className={styles.panel} aria-label="Member management">
            <h2 className={styles.heading}>Member management</h2>
            <p className={styles.panelLead}>
              {selectedActive.length === 0
                ? 'Select members on the members list, then verify, approve, or remove them.'
                : `${countLabel(selectedActive.length, 'member')} selected.`}
            </p>
            <div className={styles.actionRow}>
              <button
                type="button"
                className={styles.outlineButton}
                onClick={() => {
                  const targets = requireSelection();
                  if (targets) verifyMembers(targets);
                }}
              >
                Verify
              </button>
              <button
                type="button"
                className={styles.outlineButton}
                onClick={() => {
                  const targets = requireSelection();
                  if (targets) approveMembers(targets);
                }}
              >
                Approve
              </button>
              <button
                type="button"
                className={styles.outlineButton}
                onClick={() => askRecycle(selectedActive.map((member) => member.id))}
              >
                Move to recycle bin
              </button>
            </div>
            <SelectedMembers members={selectedActive} />
          </section>
        ) : null}

        {view === 'status' ? (
          <section className={styles.panel} aria-label="Update status">
            <h2 className={styles.heading}>Update status</h2>
            <p className={styles.panelLead}>
              {selectedActive.length === 0
                ? 'Select members on the members list, then choose a status.'
                : `Choose a status for ${countLabel(selectedActive.length, 'selected member')}.`}
            </p>
            <div className={styles.statusRow}>
              <label className={styles.inlineField}>
                Status
                <select
                  className={styles.select}
                  value={statusChoice}
                  aria-label="Status"
                  onChange={(event) => setStatusChoice(event.target.value as MemberStatus)}
                >
                  {MEMBER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className={styles.addButton} onClick={applyStatus}>
                Update selected
              </button>
            </div>
            <SelectedMembers members={selectedActive} />
          </section>
        ) : null}

        {view === 'logs' ? (
          <section className={styles.panel} aria-label="Profile Logs">
            <h2 className={styles.heading}>Profile Logs</h2>
            <p className={styles.panelLead}>Recent changes to member profile fields.</p>
            <div className={styles.panelTable}>
              <table className={styles.table}>
                <caption className={styles.caption}>Profile Logs</caption>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Member</th>
                    <th>Field</th>
                    <th>Previous</th>
                    <th>New value</th>
                    <th>Changed by</th>
                  </tr>
                </thead>
                <tbody>
                  {MEMBER_PROFILE_LOGS.map((entry) => (
                    <tr key={entry.id}>
                      <td>{formatMemberDateTime(entry.at)}</td>
                      <td>
                        <button
                          type="button"
                          className={styles.email}
                          onClick={() => {
                            setDetailId(entry.memberId);
                          }}
                        >
                          {entry.memberName}
                        </button>
                      </td>
                      <td>{entry.field}</td>
                      <td>
                        <span className={styles.clip} title={entry.previous}>
                          {entry.previous}
                        </span>
                      </td>
                      <td>
                        <span className={styles.clip} title={entry.next}>
                          {entry.next}
                        </span>
                      </td>
                      <td>{entry.changedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {view === 'schedulers' ? (
          <section className={styles.panel} aria-label="Schedulers">
            <h2 className={styles.heading}>Schedulers</h2>
            <p className={styles.panelLead}>Jobs that email or update members on a schedule.</p>
            <div className={styles.panelTable}>
              <table className={styles.table}>
                <caption className={styles.caption}>Schedulers</caption>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Frequency</th>
                    <th>Next run</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {schedulers.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{item.frequency}</td>
                      <td>{formatMemberDate(item.nextRun)}</td>
                      <td className={item.active ? styles.active : styles.paused}>
                        {item.active ? 'Active' : 'Paused'}
                      </td>
                      <td>
                        <button type="button" className={styles.linkBtn} onClick={() => runScheduler(item)}>
                          Run now
                        </button>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => toggleScheduler(item)}
                        >
                          {item.active ? 'Pause' : 'Resume'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {view === 'recycle' ? (
          <section className={styles.panel} aria-label="Recycle bin">
            <h2 className={styles.heading}>Recycle bin</h2>
            {deletedMembers.length === 0 ? (
              <EmptyState
                icon="wm-delete"
                title="Recycle bin is empty"
                description="Members you remove show up here until you delete them permanently."
                action={
                  <button type="button" className={styles.clear} onClick={() => showView('list')}>
                    Back to members list
                  </button>
                }
              />
            ) : (
              <>
                <p className={styles.panelLead}>{countLabel(deletedMembers.length, 'member')} removed.</p>
                <div className={styles.panelTable}>
                  <table className={styles.table}>
                    <caption className={styles.caption}>Recycle bin</caption>
                    <thead>
                      <tr>
                        <th>MemberID</th>
                        <th>Email address</th>
                        <th>Name</th>
                        <th>Removed</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deletedMembers.map((member) => (
                        <tr key={member.id}>
                          <td>{member.id}</td>
                          <td>
                            <button
                              type="button"
                              className={styles.email}
                              onClick={() => setDetailId(member.id)}
                            >
                              {member.email}
                            </button>
                          </td>
                          <td>{member.name}</td>
                          <td>{member.deletedAt ? formatMemberDateTime(member.deletedAt) : ''}</td>
                          <td>
                            <button
                              type="button"
                              className={styles.linkBtn}
                              onClick={() => restoreMember(member)}
                            >
                              Restore
                            </button>
                            <button
                              type="button"
                              className={styles.dangerLink}
                              onClick={() => setConfirm({ type: 'purge', id: member.id })}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        ) : null}
      </div>

      {wick && addOpen ? (
        <MemberFormModal
          wick={wick}
          draft={draft}
          onDraftChange={setDraft}
          onClose={() => setAddOpen(false)}
          onSave={saveMember}
        />
      ) : null}
      {wick && emailOpen ? (
        <EmailMembersModal
          wick={wick}
          recipients={selectedActive}
          subject={emailSubject}
          body={emailBody}
          onSubjectChange={setEmailSubject}
          onBodyChange={setEmailBody}
          onClose={() => setEmailOpen(false)}
          onSend={sendEmail}
        />
      ) : null}
      {wick && detailMember ? (
        <MemberDetailModal
          wick={wick}
          member={detailMember}
          onClose={() => setDetailId(null)}
          onVerify={() => verifyMembers([detailMember])}
          onApprove={() => approveMembers([detailMember])}
          onRecycle={() => askRecycle([detailMember.id])}
          onRestore={() => restoreMember(detailMember)}
          onDelete={() => setConfirm({ type: 'purge', id: detailMember.id })}
        />
      ) : null}
      <ConfirmModal
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm?.type === 'purge' ? 'Delete member' : 'Move to recycle bin'}
        description={
          confirm?.type === 'purge'
            ? `Delete ${confirmMember ? memberLabel(confirmMember) : 'this member'} permanently?`
            : `Move ${countLabel(confirmCount, 'member')} to the recycle bin?`
        }
        confirmLabel={confirm?.type === 'purge' ? 'Delete' : 'Move'}
        variant="critical"
        onConfirm={confirmAction}
      />
    </div>
  );
}

function SelectAllCheckbox({
  checked,
  indeterminate,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      aria-label="Select all members"
      onChange={onChange}
    />
  );
}

function SelectedMembers({ members }: { members: MemberRecord[] }) {
  if (members.length === 0) return null;
  const shown = members.slice(0, 8);
  const extra = members.length - shown.length;
  return (
    <ul className={styles.picked}>
      {shown.map((member) => (
        <li key={member.id}>
          <span>{member.email}</span>
          <span className={styles.muted}>{member.status}</span>
        </li>
      ))}
      {extra > 0 ? (
        <li className={styles.muted}>{extra.toLocaleString('en-US')} more selected</li>
      ) : null}
    </ul>
  );
}

function MemberFormModal({
  wick,
  draft,
  onDraftChange,
  onClose,
  onSave,
}: {
  wick: WickUILib;
  draft: MemberDraft;
  onDraftChange: (draft: MemberDraft) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuModalClose, WuButton, WuInput } =
    wick;
  return (
    <WuModal open variant="action" size="sm" allowExternalPortals onOpenChange={(open) => !open && onClose()}>
      <WuModalHeader>Add members</WuModalHeader>
      <WuModalContent>
        <div className={styles.form}>
          <label className={styles.field}>
            Email address
            <WuInput
              variant="outlined"
              value={draft.email}
              aria-label="Email address"
              onChange={(event) => onDraftChange({ ...draft, email: event.target.value })}
            />
          </label>
          <label className={styles.field}>
            Name
            <WuInput
              variant="outlined"
              value={draft.name}
              aria-label="Name"
              onChange={(event) => onDraftChange({ ...draft, name: event.target.value })}
            />
          </label>
          <label className={styles.field}>
            Username
            <WuInput
              variant="outlined"
              value={draft.username}
              aria-label="Username"
              onChange={(event) => onDraftChange({ ...draft, username: event.target.value })}
            />
          </label>
          <label className={styles.field}>
            Source
            <select
              className={styles.select}
              value={draft.source}
              aria-label="Source"
              onChange={(event) =>
                onDraftChange({ ...draft, source: event.target.value as MemberSource })
              }
            >
              {MEMBER_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Status
            <select
              className={styles.select}
              value={draft.status}
              aria-label="Status"
              onChange={(event) =>
                onDraftChange({ ...draft, status: event.target.value as MemberStatus })
              }
            >
              {MEMBER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Cancel</WuModalClose>
        <WuButton onClick={onSave}>Add member</WuButton>
      </WuModalFooter>
    </WuModal>
  );
}

function EmailMembersModal({
  wick,
  recipients,
  subject,
  body,
  onSubjectChange,
  onBodyChange,
  onClose,
  onSend,
}: {
  wick: WickUILib;
  recipients: MemberRecord[];
  subject: string;
  body: string;
  onSubjectChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onClose: () => void;
  onSend: () => void;
}) {
  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuModalClose, WuButton, WuInput } =
    wick;
  const preview = recipients
    .slice(0, 2)
    .map((member) => member.email)
    .join(', ');
  const extra = recipients.length - Math.min(recipients.length, 2);
  return (
    <WuModal open variant="action" size="sm" onOpenChange={(open) => !open && onClose()}>
      <WuModalHeader>Email members</WuModalHeader>
      <WuModalContent>
        <div className={styles.form}>
          <p className={styles.toLine}>
            To {countLabel(recipients.length, 'member')}
            {preview ? `: ${preview}` : ''}
            {extra > 0 ? ` and ${extra.toLocaleString('en-US')} more` : ''}
          </p>
          <label className={styles.field}>
            Subject
            <WuInput
              variant="outlined"
              value={subject}
              aria-label="Subject"
              onChange={(event) => onSubjectChange(event.target.value)}
            />
          </label>
          <label className={styles.field}>
            Message
            <textarea
              className={styles.textarea}
              value={body}
              aria-label="Message"
              onChange={(event) => onBodyChange(event.target.value)}
            />
          </label>
        </div>
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Cancel</WuModalClose>
        <WuButton onClick={onSend}>Send</WuButton>
      </WuModalFooter>
    </WuModal>
  );
}

function MemberDetailModal({
  wick,
  member,
  onClose,
  onVerify,
  onApprove,
  onRecycle,
  onRestore,
  onDelete,
}: {
  wick: WickUILib;
  member: MemberRecord;
  onClose: () => void;
  onVerify: () => void;
  onApprove: () => void;
  onRecycle: () => void;
  onRestore: () => void;
  onDelete: () => void;
}) {
  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuModalClose, WuButton } = wick;
  const removed = member.deletedAt !== null;
  return (
    <WuModal open variant="action" size="sm" onOpenChange={(open) => !open && onClose()}>
      <WuModalHeader>{memberLabel(member)}</WuModalHeader>
      <WuModalContent>
        <dl className={styles.detailList}>
          <dt>MemberID</dt>
          <dd>{member.id}</dd>
          <dt>Email address</dt>
          <dd>{member.email}</dd>
          <dt>Name</dt>
          <dd>{member.name}</dd>
          <dt>Username</dt>
          <dd>{member.username}</dd>
          <dt>Registered on</dt>
          <dd>{formatMemberDate(member.registeredOn)}</dd>
          <dt>Source</dt>
          <dd>{member.source}</dd>
          <dt>Status</dt>
          <dd>{member.status}</dd>
        </dl>
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Close</WuModalClose>
        {removed ? (
          <>
            <WuButton variant="secondary" onClick={onRestore}>
              Restore
            </WuButton>
            <WuButton color="error" onClick={onDelete}>
              Delete
            </WuButton>
          </>
        ) : (
          <>
            <WuButton variant="secondary" onClick={onVerify}>
              Verify
            </WuButton>
            <WuButton variant="secondary" onClick={onApprove}>
              Approve
            </WuButton>
            <WuButton color="error" onClick={onRecycle}>
              Recycle
            </WuButton>
          </>
        )}
      </WuModalFooter>
    </WuModal>
  );
}
