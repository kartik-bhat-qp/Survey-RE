'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import {
  RADAR_BUCKET_OPTIONS,
  RADAR_CAPABILITY_OPTIONS,
  RADAR_ISSUE_TYPE_OPTIONS,
  RADAR_PRODUCT_OPTIONS,
  RADAR_SEVERITY_OPTIONS,
  RADAR_STATUS_OPTIONS,
  formatSpamAlertDescription,
  type RadarTicketDetailModel,
  type RadarTicketFieldOption,
} from '@/data/mock-radar-ticket';
import styles from './RadarTicketDetail.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false }
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false }
);

type TabKey = 'comments' | 'youtrack' | 'attachments';

const EDITOR_TOOLS = [
  'wm-format-bold',
  'wm-format-italic',
  'wm-format-underlined',
  'wm-format-list-bulleted',
  'wm-format-list-numbered',
  'wm-link',
  'wm-image',
  'wm-table-chart',
  'wm-code',
] as const;

function FieldSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: RadarTicketFieldOption;
  options: RadarTicketFieldOption[];
  onChange: (next: RadarTicketFieldOption) => void;
}) {
  return (
    <div className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <div className={styles.selectWrap}>
        <WuSelect
          data={options}
          accessorKey={{ value: 'value', label: 'label' }}
          value={value}
          onSelect={(item) => {
            const selected = item as RadarTicketFieldOption | null;
            if (!selected) return;
            onChange(selected);
          }}
          variant="outlined"
          aria-label={label}
        />
      </div>
    </div>
  );
}

export function RadarTicketDetail({ model }: { model: RadarTicketDetailModel }) {
  const { showToast } = useWuShowToast();
  const [tab, setTab] = useState<TabKey>('comments');
  const [comment, setComment] = useState('');
  const [bucket, setBucket] = useState(model.bucket);
  const [issueType, setIssueType] = useState(model.issueType);
  const [product, setProduct] = useState(model.product);
  const [capability, setCapability] = useState(model.capability);
  const [status, setStatus] = useState(model.status);
  const [severity, setSeverity] = useState(model.severity);
  const [eta, setEta] = useState('');
  const [youtrack, setYoutrack] = useState('');

  const description = useMemo(
    () => formatSpamAlertDescription(model.spamAlert),
    [model.spamAlert]
  );

  const visibleWatchers = model.watchers.slice(0, 2);
  const extraWatchers = Math.max(0, model.watchers.length - visibleWatchers.length);
  const visiblePdms = model.pdms.slice(0, 2);
  const extraPdms = Math.max(0, model.pdms.length - visiblePdms.length);

  function handleSave(): void {
    showToast({
      message: `Radar ticket ${model.ticket.ticketId} saved`,
      variant: 'success',
    });
  }

  function handleAddComment(): void {
    const next = comment.trim();
    if (!next) {
      showToast({ message: 'Write a comment before posting.', variant: 'error' });
      return;
    }
    setComment('');
    showToast({ message: 'Comment added', variant: 'success' });
  }

  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <Link href="/cxperts/users/demo">
          <WuButton variant="outlined">Back to admin</WuButton>
        </Link>
        <Link href="/surveys">
          <WuButton variant="secondary">Back to surveys</WuButton>
        </Link>
      </div>

      <section className={styles.panel} aria-label="Radar ticket">
        <header className={styles.panelHeader}>
          <h1 className={styles.panelTitle}>
            Update ticket: {model.ticket.ticketId}
            <span className={styles.panelTitleMeta}>
              {' '}
              - [{model.dataCenterLabel}]
            </span>
          </h1>
          {model.caseId ? (
            <span className={styles.panelTitleMeta}>Case {model.caseId}</span>
          ) : null}
        </header>

        <div className={styles.panelBody}>
          <aside className={styles.sidebar}>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Customer</span>
              <div className={styles.customerRow}>
                <a
                  className={styles.customerEmail}
                  href={`mailto:${model.customerEmail}`}
                >
                  {model.customerEmail}
                </a>
                <span className={`wm-open-in-new ${styles.externalIcon}`} aria-hidden />
              </div>
            </div>

            <div className={styles.field}>
              <span className={styles.fieldLabel}>Watchers</span>
              <div className={styles.watchersRow}>
                {visibleWatchers.map((name) => (
                  <span key={name} className={styles.watcherChip}>
                    {name}
                  </span>
                ))}
                {extraWatchers > 0 ? (
                  <span className={styles.watcherMore}>+{extraWatchers}</span>
                ) : null}
              </div>
            </div>

            <FieldSelect
              label="Bucket"
              value={bucket}
              options={RADAR_BUCKET_OPTIONS}
              onChange={setBucket}
            />
            <FieldSelect
              label="Issue Type"
              value={issueType}
              options={RADAR_ISSUE_TYPE_OPTIONS}
              onChange={setIssueType}
            />
            <FieldSelect
              label="Product"
              value={product}
              options={RADAR_PRODUCT_OPTIONS}
              onChange={setProduct}
            />
            <FieldSelect
              label="Capability"
              value={capability}
              options={RADAR_CAPABILITY_OPTIONS}
              onChange={setCapability}
            />
            <FieldSelect
              label="Status"
              value={status}
              options={RADAR_STATUS_OPTIONS}
              onChange={setStatus}
            />
            <FieldSelect
              label="Severity"
              value={severity}
              options={RADAR_SEVERITY_OPTIONS}
              onChange={setSeverity}
            />
            <div className={styles.field}>
              <span className={styles.fieldLabel}>PDM</span>
              <div className={styles.watchersRow}>
                {visiblePdms.map((name) => (
                  <span key={name} className={styles.watcherChip}>
                    {name}
                  </span>
                ))}
                {extraPdms > 0 ? (
                  <span className={styles.watcherMore}>+{extraPdms}</span>
                ) : null}
              </div>
            </div>

            <div className={styles.field}>
              <span className={styles.fieldLabel}>ETA Date</span>
              <WuInput
                type="date"
                variant="outlined"
                value={eta}
                onChange={(event) => setEta(event.target.value)}
                aria-label="ETA Date"
              />
            </div>

            <div className={styles.field}>
              <span className={styles.fieldLabel}>Youtrack</span>
              <WuInput
                variant="outlined"
                placeholder="https://"
                value={youtrack}
                onChange={(event) => setYoutrack(event.target.value)}
                aria-label="Youtrack"
              />
            </div>
          </aside>

          <div className={styles.main}>
            <div className={styles.asapBanner} role="status">
              <span className={`wm-warning ${styles.asapIcon}`} aria-hidden />
              <div className={styles.asapCopy}>
                <span className={styles.asapTitle}>Check user ASAP</span>
                <span className={styles.asapText}>
                  AI Check flagged this account for spam / PII solicitation. Review the
                  survey and account before releasing publish.
                </span>
              </div>
            </div>

            <h2 className={styles.ticketHeading}>{model.title}</h2>

            <div className={styles.editorShell}>
              <div className={styles.editorToolbar} aria-hidden>
                {EDITOR_TOOLS.map((icon) => (
                  <button key={icon} type="button" className={styles.toolBtn} tabIndex={-1}>
                    <span className={icon} />
                  </button>
                ))}
              </div>
              <pre className={styles.description}>{description}</pre>
            </div>

            {model.spamAlert.spamFilterPhrases.length > 0 ? (
              <div className={styles.phraseRow} aria-label="Spam filter phrases">
                {model.spamAlert.spamFilterPhrases.map((phrase) => (
                  <span key={phrase} className={styles.phraseChip}>
                    {phrase}
                  </span>
                ))}
              </div>
            ) : null}

            {model.flaggedLocations.length > 0 ? (
              <ul className={styles.flagList} aria-label="Flagged locations">
                {model.flaggedLocations.map((location) => (
                  <li key={location} className={styles.flagItem}>
                    {location}
                  </li>
                ))}
              </ul>
            ) : null}

            <div className={styles.tabs} role="tablist" aria-label="Ticket panels">
              {(
                [
                  ['comments', 'Comments'],
                  ['youtrack', 'YouTrack'],
                  ['attachments', 'Attachments'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  className={`${styles.tab} ${tab === key ? styles.tabActive : ''}`}
                  onClick={() => setTab(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className={styles.tabPanel} role="tabpanel">
              {tab === 'comments' ? (
                <>
                  <textarea
                    className={styles.commentBox}
                    placeholder="Write a comment"
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    aria-label="Write a comment"
                  />
                  <div>
                    <WuButton variant="outlined" size="sm" onClick={handleAddComment}>
                      Add comment
                    </WuButton>
                  </div>
                  <div className={styles.commentList}>
                    {model.comments.map((item) => (
                      <article key={item.id} className={styles.commentCard}>
                        <div className={styles.commentMeta}>
                          <span className={styles.commentAuthor}>{item.authorEmail}</span>
                          <span className={styles.commentTime}>{item.relativeLabel}</span>
                        </div>
                        <p className={styles.commentBody}>{item.body}</p>
                      </article>
                    ))}
                  </div>
                </>
              ) : null}

              {tab === 'youtrack' ? (
                <p className={styles.emptyTab}>
                  No YouTrack issue linked yet. Paste a URL in the sidebar and save.
                </p>
              ) : null}

              {tab === 'attachments' ? (
                <p className={styles.emptyTab}>
                  No attachments on this spam alert ticket.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <footer className={styles.panelFooter}>
          <WuButton variant="primary" onClick={handleSave}>
            Save
          </WuButton>
        </footer>
      </section>
    </div>
  );
}
