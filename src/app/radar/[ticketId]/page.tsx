'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  PHISHING_HOLD_CHANGED,
  getRadarTicketById,
  type RadarSupportTicket,
} from '@/data/mock-phishing-publish-hold';
import { formatDate } from '@/data/mock-utils';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);
const WuCard = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCard })),
  { ssr: false }
);
const WuAlert = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAlert })),
  { ssr: false }
);

export default function RadarTicketPage() {
  const params = useParams<{ ticketId: string }>();
  const ticketId = decodeURIComponent(params.ticketId ?? '');
  const [ticket, setTicket] = useState<RadarSupportTicket | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    function sync(): void {
      setTicket(getRadarTicketById(ticketId));
      setReady(true);
    }
    sync();
    window.addEventListener(PHISHING_HOLD_CHANGED, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PHISHING_HOLD_CHANGED, sync);
      window.removeEventListener('storage', sync);
    };
  }, [ticketId]);

  if (!ready) return null;

  if (!ticket) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-10">
        <EmptyState
          icon="wm-confirmation-number"
          title="Ticket not found"
          description="This Radar ticket isn’t attached to the current AI Check hold, or the hold was cleared."
          action={
            <Link href="/surveys">
              <WuButton variant="outlined">Back to surveys</WuButton>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <PageHeader
        title={ticket.ticketId}
        description="Radar · Trust & Safety"
        action={
          <Link href="/cxperts/users/demo">
            <WuButton variant="outlined">Back to admin</WuButton>
          </Link>
        }
      />

      <WuCard className="p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Subject
            </dt>
            <dd className="mt-1 text-sm text-gray-900">{ticket.subject}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Status
            </dt>
            <dd className="mt-1 text-sm font-semibold text-gray-900">{ticket.status}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Assigned to
            </dt>
            <dd className="mt-1 text-sm text-gray-900">{ticket.assignedTeam}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Created
            </dt>
            <dd className="mt-1 text-sm text-gray-900">{formatDate(ticket.createdAt)}</dd>
          </div>
          {ticket.callSlotLabel ? (
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Call window
              </dt>
              <dd className="mt-1 text-sm text-gray-900">{ticket.callSlotLabel}</dd>
            </div>
          ) : null}
        </dl>
        <WuAlert variant="info" className="mt-6" Icon={<span className="wm-info" aria-hidden />}>
          Prototype Radar ticket view. Full Radar workflows are not wired in this build.
        </WuAlert>
      </WuCard>
    </div>
  );
}
