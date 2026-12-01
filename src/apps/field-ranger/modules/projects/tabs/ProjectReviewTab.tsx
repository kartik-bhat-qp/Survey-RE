'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { ManualQcCallPanel } from '@field-ranger/components/shared/ManualQcCallPanel';
import { MetricCard } from '@field-ranger/components/shared/MetricCard';
import { SegmentedTabs } from '@field-ranger/components/shared/SegmentedTabs';
import {
  approveReviewItem,
  bulkUpdateReviewItems,
  rejectReviewItem,
  updateReviewItem,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { ProjectOutletContext } from '@field-ranger/modules/projects/ProjectLayout';
import type {
  ManualQcCallOutcome,
  RejectionReason,
  ReviewQueueItem,
  ReviewStatus,
} from '@field-ranger/types/models';

import styles from './ProjectReviewTab.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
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
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
  { ssr: false },
);

const STATUS_TABS = [
  { id: 'UNVERIFIED', label: 'Unverified' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'REJECTED', label: 'Rejected' },
  { id: 'ALL', label: 'All' },
];

const REJECTION_OPTIONS: { value: RejectionReason; label: string }[] = [
  { value: 'GPS_OUTSIDE_AREA', label: 'GPS outside area' },
  { value: 'GPS_MISSING', label: 'GPS missing' },
  { value: 'AUDIO_MISSING', label: 'Audio missing' },
  { value: 'AUDIO_INVALID', label: 'Audio not an interview' },
  { value: 'TOO_FAST', label: 'Completed too fast' },
  { value: 'DUPLICATE_RESPONDENT', label: 'Duplicate respondent' },
  { value: 'NOT_ASSIGNED_CONTACT', label: 'Not an assigned contact' },
  { value: 'ANSWERS_IMPLAUSIBLE', label: 'Answers implausible' },
  { value: 'OTHER', label: 'Other' },
];

const MOCK_ANSWERS = [
  { question: 'How satisfied are you with municipal services?', answer: 'Somewhat satisfied' },
  { question: 'Which ward do you live in?', answer: 'Kothrud' },
  { question: 'Monthly electricity spend (₹)', answer: '2,400' },
  { question: 'Would you recommend improvements?', answer: 'Yes — street lighting' },
];

function statusLabel(status: ReviewStatus): string {
  if (status === 'APPROVED') return 'Approved';
  if (status === 'REJECTED') return 'Rejected';
  return 'Unverified';
}

function agentInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function callOutcomeShort(outcome: ManualQcCallOutcome): string {
  switch (outcome) {
    case 'REACHED_CONFIRMED':
      return 'Confirmed';
    case 'NO_ANSWER':
      return 'No answer';
    case 'WRONG_NUMBER':
      return 'Wrong #';
    case 'REFUSED':
      return 'Refused';
  }
}

export function ProjectReviewTab() {
  const { project } = useOutletContext<ProjectOutletContext>();
  const { reviewItems, agents } = useMockStore();
  const { showToast } = useWuShowToast();

  const [statusTab, setStatusTab] = useState('UNVERIFIED');
  const [selected, setSelected] = useState<ReviewQueueItem[]>([]);
  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'answers' | 'evidence' | 'call'>('answers');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState<RejectionReason>('OTHER');
  const [rejectNote, setRejectNote] = useState('');

  const projectItems = useMemo(
    () => reviewItems.filter((r) => r.projectId === project.id),
    [reviewItems, project.id],
  );

  const detailItem = useMemo(
    () => (detailItemId ? projectItems.find((r) => r.id === detailItemId) ?? null : null),
    [detailItemId, projectItems],
  );

  useEffect(() => {
    if (detailItemId && !detailItem) setDetailItemId(null);
  }, [detailItemId, detailItem]);

  const metrics = useMemo(() => {
    const collected = project.completedSubmissionCount || projectItems.length;
    const approved = projectItems.filter((r) => r.reviewStatus === 'APPROVED').length;
    const pending = projectItems.filter((r) => r.reviewStatus === 'UNVERIFIED').length;
    const replacements = projectItems.filter((r) => r.reviewStatus === 'REJECTED').length;
    return { collected, approved, pending, replacements };
  }, [project.completedSubmissionCount, projectItems]);

  const filtered = useMemo(() => {
    if (statusTab === 'ALL') return projectItems;
    return projectItems.filter((r) => r.reviewStatus === statusTab);
  }, [projectItems, statusTab]);

  const openDetail = useCallback((item: ReviewQueueItem, tab: 'answers' | 'evidence' | 'call' = 'answers') => {
    setDetailItemId(item.id);
    setDetailTab(tab);
    setRejectOpen(false);
    setRejectNote('');
  }, []);

  const columns = useMemo(
    () =>
      [
      {
        id: 'response',
        header: 'Response',
        cell: ({ row }) => (
          <button
            type="button"
            className="fr-link-button"
            onClick={() => openDetail(row.original)}
            style={{ textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <div style={{ fontWeight: 500 }}>{row.original.respondentName}</div>
            <div style={{ fontSize: 12, color: 'var(--fr-gray-500)' }}>
              {row.original.questionproResponseId}
            </div>
          </button>
        ),
      },
      {
        id: 'agent',
        header: 'Collected by',
        cell: ({ row }) => {
          const agent = agents.find((a) => a.id === row.original.agentId);
          const color = agent?.color ?? '#6366f1';
          return (
            <div className={styles.agentCell}>
              <span className={styles.avatar} style={{ background: color }}>
                {agentInitials(row.original.agentName)}
              </span>
              <span>{row.original.agentName}</span>
            </div>
          );
        },
      },
      {
        id: 'audit',
        header: 'Audit',
        cell: ({ row }) => {
          const ev = row.original.evidence;
          if (!ev) return '—';
          return (
            <div className={styles.auditIcons}>
              <span>🖼 {ev.imageCount}</span>
              <span>🎤 {ev.audioCount}</span>
              <span>📍 {ev.locationCount}</span>
            </div>
          );
        },
      },
      {
        id: 'call',
        header: 'Call',
        cell: ({ row }) => {
          const record = row.original.callRecord;
          if (!record) {
            return (
              <button
                type="button"
                className={styles.callLink}
                onClick={() => openDetail(row.original, 'call')}
              >
                Call
              </button>
            );
          }
          return (
            <button
              type="button"
              className={styles.callDone}
              onClick={() => openDetail(row.original, 'call')}
              title={record.note ?? undefined}
            >
              {callOutcomeShort(record.outcome)}
            </button>
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => statusLabel(row.original.reviewStatus),
      },
      {
        id: 'menu',
        header: '',
        cell: ({ row }) => (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            <WuButton variant="link" onClick={() => openDetail(row.original)}>
              View details
            </WuButton>
            <WuButton variant="link" onClick={() => openDetail(row.original, 'call')}>
              Call
            </WuButton>
            <WuButton
              variant="link"
              onClick={() => {
                approveReviewItem(row.original.id);
                showToast({ message: 'Response accepted.', variant: 'success' });
              }}
            >
              Accept
            </WuButton>
            <WuButton
              variant="link"
              color="error"
              onClick={() => {
                openDetail(row.original);
                setRejectOpen(true);
              }}
            >
              Reject
            </WuButton>
            {row.original.reviewStatus !== 'UNVERIFIED' ? (
              <WuButton
                variant="link"
                onClick={() => {
                  updateReviewItem(row.original.id, {
                    reviewStatus: 'UNVERIFIED',
                    rejectionReason: null,
                    rejectionNote: null,
                  });
                  showToast({ message: 'Decision undone.', variant: 'info' });
                }}
              >
                Undo decision
              </WuButton>
            ) : null}
          </div>
        ),
      },
      ] as IWuTableColumnDef<ReviewQueueItem>[],
    [agents, openDetail, showToast],
  );

  const rowSelection: IWuTableRowSelection<ReviewQueueItem> = {
    isEnabled: true,
    selectedRows: selected,
    onRowSelect: (next) => {
      setSelected((prev) => (typeof next === 'function' ? next(prev) : next));
    },
    rowUniqueKey: 'id',
  };

  const bulkAccept = () => {
    bulkUpdateReviewItems(
      selected.map((r) => r.id),
      { reviewStatus: 'APPROVED', rejectionReason: null, rejectionNote: null },
    );
    setSelected([]);
    showToast({ message: 'Selected responses accepted.', variant: 'success' });
  };

  const bulkReject = () => {
    bulkUpdateReviewItems(
      selected.map((r) => r.id),
      {
        reviewStatus: 'REJECTED',
        rejectionReason: 'OTHER',
        rejectionNote: 'Bulk rejected during human QC.',
      },
    );
    setSelected([]);
    showToast({ message: 'Selected responses rejected.', variant: 'success' });
  };

  const submitReject = () => {
    if (!detailItem) return;
    rejectReviewItem(detailItem.id, rejectReason, rejectNote);
    setRejectOpen(false);
    setDetailItemId(null);
    showToast({ message: 'Response rejected.', variant: 'success' });
  };

  const siblingNav = (dir: -1 | 1) => {
    if (!detailItem) return;
    const idx = filtered.findIndex((r) => r.id === detailItem.id);
    const next = filtered[idx + dir];
    if (next) setDetailItemId(next.id);
  };

  return (
    <div>
      <div className={styles.metrics}>
        <MetricCard label="Collected" value={String(metrics.collected)} accent="indigo" />
        <MetricCard label="Approved" value={String(metrics.approved)} accent="green" valueTone="green" />
        <MetricCard label="Pending review" value={String(metrics.pending)} accent="amber" />
        <MetricCard
          label="Replacements needed"
          value={String(metrics.replacements)}
          accent="red"
          valueTone="red"
        />
      </div>

      <div className={styles.tabsRow}>
        <SegmentedTabs items={STATUS_TABS} activeId={statusTab} onChange={setStatusTab} />
      </div>

      {selected.length > 0 ? (
        <div className={styles.bulkBar}>
          <WuButton variant="primary" onClick={bulkAccept}>
            Accept
          </WuButton>
          <WuButton variant="outline" color="error" onClick={bulkReject}>
            Reject
          </WuButton>
          <WuButton variant="link" onClick={() => setSelected([])}>
            Clear selection
          </WuButton>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title="Nothing to review"
          description="Responses appear here once agents collect them and the sync picks them up. Open a response’s Call tab to verify by phone."
        />
      ) : (
        <WuTable
          data={filtered as unknown[]}
          columns={columns as unknown as IWuTableColumnDef<unknown>[]}
          rowSelection={rowSelection as unknown as IWuTableRowSelection<unknown>}
          isLoading={false}
        />
      )}

      {detailItem ? (
        <WuModal
          open={Boolean(detailItem)}
          onOpenChange={(open) => {
            if (!open) setDetailItemId(null);
          }}
          variant="action"
          size="lg"
        >
          <WuModalHeader>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                {detailItem.respondentName} · {statusLabel(detailItem.reviewStatus)}
                {detailItem.callRecord ? (
                  <span className={styles.headerCallHint}>
                    {' '}
                    · Call: {callOutcomeShort(detailItem.callRecord.outcome)}
                  </span>
                ) : null}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <WuButton variant="outline" size="sm" onClick={() => siblingNav(-1)}>
                  Previous response
                </WuButton>
                <WuButton variant="outline" size="sm" onClick={() => siblingNav(1)}>
                  Next response
                </WuButton>
              </div>
            </div>
          </WuModalHeader>
          <WuModalContent>
            <SegmentedTabs
              items={[
                { id: 'answers', label: 'Answers' },
                { id: 'evidence', label: 'Evidence' },
                { id: 'call', label: 'Call' },
              ]}
              activeId={detailTab}
              onChange={(id) => setDetailTab(id as 'answers' | 'evidence' | 'call')}
            />
            {detailTab === 'answers' ? (
              <div className={styles.drawerSection}>
                {MOCK_ANSWERS.map((row) => (
                  <div key={row.question} className={styles.qaRow}>
                    <div className={styles.qaQ}>{row.question}</div>
                    <div className={styles.qaA}>{row.answer}</div>
                  </div>
                ))}
              </div>
            ) : null}
            {detailTab === 'evidence' ? (
              <div className={styles.drawerSection}>
                <p style={{ fontSize: 14, fontWeight: 500 }}>Map of where this survey was taken</p>
                <WuButton
                  variant="link"
                  onClick={() => showToast({ message: 'Opening in maps…', variant: 'info' })}
                >
                  Open in maps
                </WuButton>
                <p style={{ fontSize: 14, color: 'var(--fr-gray-600)' }}>
                  Photos: {detailItem.evidence?.imageCount ?? 0} · Audio:{' '}
                  {detailItem.evidence?.audioCount ?? 0} · Location:{' '}
                  {detailItem.evidence?.locationCount ?? 0}
                </p>
              </div>
            ) : null}
            {detailTab === 'call' ? <ManualQcCallPanel item={detailItem} /> : null}

            {rejectOpen ? (
              <div style={{ marginTop: 20, borderTop: '1px solid var(--fr-gray-200)', paddingTop: 16 }}>
                <WuSelect
                  data={REJECTION_OPTIONS}
                  accessorKey={{ value: 'value', label: 'label' }}
                  value={REJECTION_OPTIONS.find((o) => o.value === rejectReason) ?? null}
                  onSelect={(option) => {
                    if (
                      option &&
                      !Array.isArray(option) &&
                      typeof option === 'object' &&
                      'value' in option
                    ) {
                      setRejectReason((option as { value: RejectionReason }).value);
                    }
                  }}
                />
                <div style={{ marginTop: 12 }}>
                  <WuTextarea
                    value={rejectNote}
                    maxLength={500}
                    rows={4}
                    onChange={(e) => setRejectNote(e.target.value)}
                  />
                  <div className={styles.charCount}>{rejectNote.length}/500</div>
                </div>
              </div>
            ) : null}
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {rejectOpen ? (
              <>
                <WuButton variant="outline" onClick={() => setRejectOpen(false)}>
                  Cancel
                </WuButton>
                <WuButton variant="primary" color="error" onClick={submitReject}>
                  Reject
                </WuButton>
              </>
            ) : (
              <>
                {detailTab !== 'call' ? (
                  <WuButton variant="outline" onClick={() => setDetailTab('call')}>
                    Call the respondent yourself
                  </WuButton>
                ) : null}
                <WuButton variant="outline" color="error" onClick={() => setRejectOpen(true)}>
                  Reject
                </WuButton>
                <WuButton
                  variant="primary"
                  onClick={() => {
                    approveReviewItem(detailItem.id);
                    setDetailItemId(null);
                    showToast({ message: 'Response accepted.', variant: 'success' });
                  }}
                >
                  Accept
                </WuButton>
              </>
            )}
          </WuModalFooter>
        </WuModal>
      ) : null}
    </div>
  );
}