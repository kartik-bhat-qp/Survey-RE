'use client';

import { useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { LeavingSoonBadge } from '@/components/surveys/LeavingSoonBadge';
import { useWickUILib } from '@/components/ui/useWickUILib';
import { usePhishingHoldState } from '@/hooks/usePhishingPublishHold';
import { formatDate } from '@/data/mock-utils';
import {
  PHONE_VERIFICATION_LEAVING_SOON_BODY,
  radarTicketHref,
  resetPhishingHoldState,
  setVerificationChannelStatus,
  type RadarSupportTicket,
  type VerificationChannelStatus,
  type VerificationEditChannel,
} from '@/data/mock-phishing-publish-hold';
import { setSurveyFooterBrand } from '@/lib/survey-suite-footer-brand';
import styles from './CxpertsUserDetailsPage.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);

const STATUS_OPTIONS: VerificationChannelStatus[] = ['Verified', 'Unverified', 'Blocked'];

const CHANNEL_LABEL: Record<VerificationEditChannel, string> = {
  email: 'Email account verification status',
  phone: 'Account verification · Phone call',
  phone2fa: 'Phone 2FA verification status',
  aiCheck: 'Account verification · QuestionPro AI Review',
};

type VisibleVerificationChannel = VerificationEditChannel;

const VERIFY_ROWS: {
  channel: VisibleVerificationChannel;
  icon: string;
  label: ReactNode;
}[] = [
  {
    channel: 'email',
    icon: 'wm-mail',
    label: 'Email account verification status',
  },
  {
    channel: 'phone',
    icon: 'wm-phone-enabled',
    label: (
      <>
        Account verification · Phone call
        <LeavingSoonBadge variant="inline" body={PHONE_VERIFICATION_LEAVING_SOON_BODY} />
      </>
    ),
  },
  {
    channel: 'phone2fa',
    icon: 'wm-smartphone',
    label: (
      <>
        Phone <span className={styles.twoFaMark}>2FA</span> verification status
      </>
    ),
  },
  {
    channel: 'aiCheck',
    icon: 'wc-ai',
    label: 'Account verification · QuestionPro AI Review',
  },
];

function StatusPill({ status }: { status: VerificationChannelStatus }) {
  const tone =
    status === 'Verified'
      ? styles.pillVerified
      : status === 'Blocked'
        ? styles.pillBlocked
        : styles.pillUnverified;
  return (
    <span className={`${styles.pill} ${tone}`}>
      {status === 'Verified' ? (
        <span className="wm-check" aria-hidden />
      ) : (
        <span className="wm-close" aria-hidden />
      )}
      {status === 'Unverified' ? 'Not verified' : status}
    </span>
  );
}

function statusForChannel(
  verification: {
    emailStatus: VerificationChannelStatus;
    phoneStatus: VerificationChannelStatus;
    phone2faStatus: VerificationChannelStatus;
    aiCheckStatus: VerificationChannelStatus;
  },
  channel: VisibleVerificationChannel,
  opts?: { forceAiCheckBlocked?: boolean }
): VerificationChannelStatus {
  switch (channel) {
    case 'email':
      return verification.emailStatus;
    case 'phone':
      return verification.phoneStatus;
    case 'phone2fa':
      return verification.phone2faStatus;
    case 'aiCheck':
      // Flagged account / open RT → always show Blocked until CX clears AI Check.
      if (opts?.forceAiCheckBlocked) return 'Blocked';
      return verification.aiCheckStatus;
  }
}

function EditVerificationModal({
  open,
  channel,
  current,
  onClose,
  onSave,
}: {
  open: boolean;
  channel: VisibleVerificationChannel | null;
  current: VerificationChannelStatus;
  onClose: () => void;
  onSave: (status: VerificationChannelStatus, note: string) => void;
}) {
  const wick = useWickUILib();
  const [status, setStatus] = useState<VerificationChannelStatus>(current);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setStatus(current);
    setNote('');
  }, [open, current, channel]);

  if (!open || !wick || !channel) return null;

  const {
    WuModal,
    WuModalHeader,
    WuModalContent,
    WuModalFooter,
    WuModalClose,
    WuButton: ModalButton,
    WuRadioGroup,
    WuTextarea,
  } = wick;
  const label = CHANNEL_LABEL[channel];

  return (
    <WuModal
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      variant="action"
      size="sm"
    >
      <WuModalHeader>Edit verification status</WuModalHeader>
      <WuModalContent>
        <div className={styles.editForm}>
          <WuRadioGroup
            label={label}
            orientation="vertical"
            value={status}
            options={STATUS_OPTIONS.map((option) => ({
              value: option,
              label: option === 'Unverified' ? 'Not verified' : option,
            }))}
            onChange={(next) => setStatus(next as VerificationChannelStatus)}
          />
          <WuTextarea
            Label="Audit note (optional)"
            variant="outlined"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Phishing hold case #…"
          />
        </div>
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Cancel</WuModalClose>
        <ModalButton
          color="primary"
          onClick={() => {
            onSave(status, note);
            onClose();
          }}
        >
          Save
        </ModalButton>
      </WuModalFooter>
    </WuModal>
  );
}

function AiCheckTicketsModal({
  open,
  tickets,
  onClose,
}: {
  open: boolean;
  tickets: RadarSupportTicket[];
  onClose: () => void;
}) {
  const wick = useWickUILib();

  if (!open || !wick) return null;

  const {
    WuModal,
    WuModalHeader,
    WuModalContent,
    WuModalFooter,
    WuModalClose,
    WuAlert,
  } = wick;

  return (
    <WuModal
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      variant="action"
      size="md"
    >
      <WuModalHeader>AI Check tickets</WuModalHeader>
      <WuModalContent>
        {tickets.length === 0 ? (
          <WuAlert variant="info" Icon={<span className="wm-confirmation-number" aria-hidden />}>
            No Radar tickets attached to this AI Check yet.
          </WuAlert>
        ) : (
          <ul className={styles.ticketList} aria-label="Radar tickets">
            {tickets.map((ticket) => (
              <li key={ticket.ticketId} className={styles.ticketRow}>
                <div className={styles.ticketMain}>
                  <Link
                    href={radarTicketHref(ticket.ticketId)}
                    className={styles.ticketIdLink}
                    onClick={onClose}
                  >
                    {ticket.ticketId}
                  </Link>
                  <span className={styles.ticketSubject}>{ticket.subject}</span>
                </div>
                <div className={styles.ticketMeta}>
                  <span>{ticket.status}</span>
                  <span aria-hidden>·</span>
                  <span>{formatDate(ticket.createdAt)}</span>
                  {ticket.callSlotLabel ? (
                    <>
                      <span aria-hidden>·</span>
                      <span>{ticket.callSlotLabel}</span>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Close</WuModalClose>
      </WuModalFooter>
    </WuModal>
  );
}

function FieldRow({
  label,
  value,
  editable,
  onEdit,
}: {
  label: string;
  value: ReactNode;
  editable?: boolean;
  onEdit?: () => void;
}) {
  return (
    <div className={styles.fieldRow}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.fieldValue}>
        {value}
        {editable ? (
          <button
            type="button"
            className={styles.inlineEdit}
            aria-label={`Edit ${label}`}
            onClick={onEdit}
          >
            <span className="wm-edit" aria-hidden />
          </button>
        ) : null}
      </span>
    </div>
  );
}

export function CxpertsUserDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useWuShowToast();
  const state = usePhishingHoldState();
  const aiCheckTickets =
    state.account.radarTickets.length > 0
      ? state.account.radarTickets
      : state.account.radarTicket
        ? [state.account.radarTicket]
        : [];
  const [ticketsOpen, setTicketsOpen] = useState(false);
  const userId = String(params.id ?? 'demo');

  const [editChannel, setEditChannel] = useState<VisibleVerificationChannel | null>(null);
  const [blockMultiUse, setBlockMultiUse] = useState(true);

  const forceAiCheckBlocked =
    state.account.publishSendPaused ||
    state.account.suspended ||
    aiCheckTickets.length > 0;

  const editCurrent: VerificationChannelStatus = editChannel
    ? statusForChannel(state.verification, editChannel, { forceAiCheckBlocked })
    : 'Verified';

  const publishLabel = state.account.suspended
    ? 'Suspended'
    : state.account.publishSendPaused
      ? 'Paused'
      : 'Active';

  function toastPlaceholder(message: string): void {
    showToast({ message, variant: 'info' });
  }

  return (
    <div className={styles.shell}>
      <header className={styles.orgHeader}>
        <div className={styles.orgHeaderMain}>
          <div className={styles.orgTitleRow}>
            <span className={`wm-domain ${styles.orgIcon}`} aria-hidden />
            <h1 className={styles.orgName}>Meridian Fieldworks</h1>
          </div>
          <div className={styles.orgMeta}>
            <span>
              Org ID <strong>8142209</strong>
            </span>
            <span className={styles.metaSep} aria-hidden>
              |
            </span>
            <span>Essentials (Annual)</span>
            <span className={styles.metaSep} aria-hidden>
              |
            </span>
            <span>Mar 1, 2026 – Feb 28, 2027</span>
            <span className={styles.metaSep} aria-hidden>
              |
            </span>
            <span className={styles.health}>
              Account health <span className={styles.healthDot} aria-hidden />
            </span>
          </div>
        </div>
        <div className={styles.orgHeaderRight}>
          <div className={styles.owners}>
            <span className={styles.ownersLabel}>Account owners</span>
            <span className={styles.ownerAvatars}>
              <span className={styles.avatar}>RK</span>
              <span className={styles.avatar}>JN</span>
              <span className={styles.avatar}>TM</span>
            </span>
          </div>
          <div className={styles.orgUserSelect} title="Org users">
            <span className={`wm-search ${styles.orgUserSearch}`} aria-hidden />
            <span className={styles.orgUserEmail}>ava.meridian@meridianfield…</span>
            <span className={styles.orgUserWhen}>4 days ago</span>
            <span className="wm-arrow-drop-down" aria-hidden />
          </div>
          <WuButton color="primary">Login</WuButton>
        </div>
      </header>

      <div className={styles.layout}>
        <nav className={styles.sideNav} aria-label="Admin navigation">
          <p className={styles.navGroup}>User</p>
          <span className={`${styles.navItem} ${styles.navActive}`}>
            <span className="wm-person" aria-hidden />
            User details
          </span>
          <span className={styles.navItem}>
            <span className="wm-list" aria-hidden />
            Logs
          </span>
          <span className={styles.navItem}>
            <span className="wm-inventory" aria-hidden />
            Product details
          </span>
          <p className={styles.navGroup}>Organization</p>
          <span className={styles.navItem}>
            <span className="wm-dashboard" aria-hidden />
            Overview
          </span>
          <span className={styles.navItem}>
            <span className="wm-group" aria-hidden />
            Organization users
          </span>
          <span className={styles.navItem}>
            <span className="wm-payments" aria-hidden />
            Billing
          </span>
          <span className={styles.navItem}>
            <span className="wm-edit-note" aria-hidden />
            Scratchpad
          </span>
          <span className={styles.navItem}>
            <span className="wm-work" aria-hidden />
            Opportunities
          </span>
          <span className={styles.navItem}>
            <span className="wm-confirmation-number" aria-hidden />
            Tickets
          </span>
          <span className={styles.navItem}>
            <span className="wm-error" aria-hidden />
            Errors
          </span>
          <span className={styles.navItem}>
            <span className="wm-folder" aria-hidden />
            Files
          </span>
          <span className={styles.navItem}>
            <span className="wm-security" aria-hidden />
            Security
          </span>
        </nav>

        <main className={styles.main}>
          <div className={styles.mainTop}>
            <h2 className={styles.pageTitle}>User details</h2>
            <div className={styles.mainTopActions}>
              {state.account.publishSendPaused || state.account.suspended ? (
                <WuButton
                  variant="outlined"
                  onClick={() => {
                    resetPhishingHoldState();
                    setSurveyFooterBrand('essentials');
                    setEditChannel(null);
                  }}
                >
                  Exit AI Check
                </WuButton>
              ) : null}
              <WuButton variant="secondary" onClick={() => router.push('/surveys')}>
                Back to Surveys
              </WuButton>
            </div>
          </div>

          <div className={styles.topGrid}>
            <section className={styles.card}>
              <h3 className={styles.cardTitle}>Account information</h3>

              <div className={styles.sectionBlock}>
                <div className={styles.userIdRow}>
                  <span className={styles.sectionLabel}>User ID</span>
                  <strong className={styles.userIdValue}>
                    {userId === 'demo' ? '9021487' : userId}
                  </strong>
                  <button
                    type="button"
                    className={styles.copyBtn}
                    aria-label="Copy user ID"
                    onClick={() => toastPlaceholder('User ID copied')}
                  >
                    <span className="wm-content-copy" aria-hidden />
                  </button>
                </div>
                <p className={styles.mutedLine}>Active · Last status change Mar 18, 2026</p>
              </div>

              <div className={styles.sectionBlock}>
                <h4 className={styles.sectionHeading}>Account info</h4>
                <FieldRow label="Name" value="Ava Meridian" />
                <FieldRow
                  label="Email"
                  value="ava.meridian@meridianfieldworks.example"
                  editable
                  onEdit={() => toastPlaceholder('Edit email (prototype)')}
                />
                <FieldRow
                  label="Phone number"
                  value="+1 555 014 8821"
                  editable
                  onEdit={() => toastPlaceholder('Edit phone (prototype)')}
                />
              </div>

              <div className={styles.sectionBlock}>
                <h4 className={styles.sectionHeading}>User license</h4>
                <FieldRow
                  label="Status"
                  value={
                    <span
                      className={
                        publishLabel === 'Active' ? styles.licenseActive : styles.licensePaused
                      }
                    >
                      {publishLabel}
                    </span>
                  }
                />
                <FieldRow label="License type" value="Essentials (Annual)" />
              </div>

              <div className={styles.sectionBlock}>
                <h4 className={styles.sectionHeading}>Account details</h4>
                <FieldRow label="Creation date" value="Mar 1, 2025" />
                <FieldRow label="Last access" value="Nov 26, 2026 · 198.51.100.42" />
                <FieldRow label="Signup IP country" value="CA" />
                <FieldRow label="Business segment" value="Research Agency" />
              </div>

              <div className={styles.sectionBlock}>
                <h4 className={styles.sectionHeading}>Account owners</h4>
                <FieldRow label="Account manager" value="Ravi K." />
                <FieldRow label="Customer success" value="Jules N." />
                <FieldRow label="Account executive" value="Tessa M." />
              </div>

              <div className={styles.sectionBlock}>
                <h4 className={styles.sectionHeading}>Product</h4>
                <FieldRow label="UTM source" value="partner-webinar" />
                <FieldRow label="Signup product" value="Essentials" />
              </div>

              <div className={styles.valueBox}>
                <span className={styles.valueAmount}>$86k</span>
                <span className={styles.valueLabel}>Total customer value</span>
              </div>
            </section>

            <div className={styles.rightCol}>
              <section className={styles.card}>
                <h3 className={styles.cardTitle}>Miscellaneous</h3>
                <p className={styles.miscLabel}>Send mail messages</p>
                <div className={styles.miscLinks}>
                  <button type="button" className={styles.textLink} onClick={() => toastPlaceholder('Password email queued')}>
                    Password
                  </button>
                  <button type="button" className={styles.textLink} onClick={() => toastPlaceholder('Welcome message queued')}>
                    Welcome message
                  </button>
                  <button type="button" className={styles.textLink} onClick={() => toastPlaceholder('Usage statement queued')}>
                    Usage statement
                  </button>
                </div>
                <button
                  type="button"
                  className={styles.textLink}
                  onClick={() => toastPlaceholder('Salesforce v2 reset (prototype)')}
                >
                  Reset salesforce v2 integration
                </button>
              </section>

              <section className={styles.card}>
                <h3 className={styles.cardTitle}>Abuse report</h3>
                <div className={styles.abuseRow}>
                  <span>Org abuse count</span>
                  <strong>28 / 497</strong>
                  <span className={styles.abusePct}>0.05%</span>
                </div>
                <div className={styles.abuseBar}>
                  <span style={{ width: '5%' }} />
                </div>
                <div className={styles.abuseRow}>
                  <span>Survey report abuse</span>
                  <strong>0 / 30</strong>
                </div>
                <div className={styles.abuseBar}>
                  <span style={{ width: '0%' }} />
                </div>
                <div className={styles.abuseRow}>
                  <span>User abuse count</span>
                  <strong>{state.verification.abuseCount || 11}</strong>
                </div>
                {state.verification.lastNote ? (
                  <p className={styles.notePreview}>{state.verification.lastNote}</p>
                ) : null}
              </section>
            </div>
          </div>

          <section className={styles.card}>
            <h3 className={styles.cardTitle}>User settings</h3>
            <h4 className={styles.sectionHeading}>Verification status</h4>

            <ul className={styles.verifyList} aria-label="Verification status">
              {VERIFY_ROWS.map((row) => {
                const channelStatus = statusForChannel(state.verification, row.channel, {
                  forceAiCheckBlocked,
                });
                const showTickets =
                  row.channel === 'aiCheck' &&
                  (aiCheckTickets.length > 0 || channelStatus === 'Blocked');
                return (
                  <li key={row.channel} className={styles.verifyRow}>
                    <span className={`${row.icon} ${styles.verifyIcon}`} aria-hidden />
                    <span className={styles.verifyLabel}>{row.label}</span>
                    <span className={styles.verifyStatus}>
                      {showTickets ? (
                        <button
                          type="button"
                          className={styles.ticketsBtn}
                          aria-label={`View ${aiCheckTickets.length} AI Check ticket${
                            aiCheckTickets.length === 1 ? '' : 's'
                          }`}
                          title="View AI Check tickets"
                          onClick={() => setTicketsOpen(true)}
                        >
                          <span className={`wm-confirmation-number ${styles.ticketsIcon}`} aria-hidden />
                        </button>
                      ) : null}
                      <StatusPill status={channelStatus} />
                    </span>
                    <button
                      type="button"
                      className={styles.editBtn}
                      aria-label={`Edit ${CHANNEL_LABEL[row.channel]}`}
                      onClick={() => setEditChannel(row.channel)}
                    >
                      <span className="wm-edit" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={styles.card}>
            <div className={styles.deviceHeader}>
              <h3 className={styles.cardTitle}>Device key details</h3>
              <div className={styles.deviceActions}>
                <label className={styles.deviceToggle}>
                  <input
                    type="checkbox"
                    checked={blockMultiUse}
                    onChange={(e) => setBlockMultiUse(e.target.checked)}
                  />
                  Block multi use of device keys
                </label>
                <button
                  type="button"
                  className={styles.textLink}
                  onClick={() => toastPlaceholder('All keys activated')}
                >
                  Activate all keys
                </button>
                <button
                  type="button"
                  className={styles.textLink}
                  onClick={() => toastPlaceholder('Add single device key')}
                >
                  + Add single device key
                </button>
                <WuButton
                  color="primary"
                  size="sm"
                  onClick={() => toastPlaceholder('Bulk add device keys')}
                >
                  + Bulk add device keys
                </WuButton>
              </div>
            </div>
            <div className={styles.deviceTabs}>
              <span className={styles.deviceTabActive}>Active</span>
              <span className={styles.deviceTab}>Inactive (1)</span>
              <span className={styles.deviceTab}>Default (1)</span>
              <span className={styles.deviceTab}>Total (2)</span>
              <button
                type="button"
                className={styles.setExpiry}
                onClick={() => toastPlaceholder('Set expiry date')}
              >
                Set expiry date
              </button>
            </div>
            <table className={styles.deviceTable}>
              <thead>
                <tr>
                  <th>Device key</th>
                  <th>Status</th>
                  <th>No. of devices</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={3} className={styles.deviceEmpty}>
                    No device keys found.
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </main>
      </div>

      <footer className={styles.footer}>
        <span>QuestionPro Admin</span>
      </footer>

      <EditVerificationModal
        open={editChannel !== null}
        channel={editChannel}
        current={editCurrent}
        onClose={() => setEditChannel(null)}
        onSave={(status, note) => {
          if (!editChannel) return;
          const wasBlocked = state.verification.aiCheckStatus === 'Blocked';
          setVerificationChannelStatus(editChannel, status, note);
          if (editChannel === 'aiCheck' && status === 'Verified' && wasBlocked) {
            showToast({
              message: 'Review cleared — you can publish and send again.',
              variant: 'success',
            });
            return;
          }
          showToast({
            message: `${CHANNEL_LABEL[editChannel]} → ${
              status === 'Unverified' ? 'Not verified' : status
            }`,
            variant: 'success',
          });
        }}
      />

      <AiCheckTicketsModal
        open={ticketsOpen}
        tickets={aiCheckTickets}
        onClose={() => setTicketsOpen(false)}
      />
    </div>
  );
}
