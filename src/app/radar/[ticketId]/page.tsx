'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { EmptyState } from '@/components/ui/EmptyState';
import { RadarTicketDetail } from '@/components/radar/RadarTicketDetail';
import {
  PHISHING_HOLD_CHANGED,
} from '@/data/mock-phishing-publish-hold';
import {
  buildRadarTicketDetail,
  type RadarTicketDetailModel,
} from '@/data/mock-radar-ticket';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);

export default function RadarTicketPage() {
  const params = useParams<{ ticketId: string }>();
  const ticketId = decodeURIComponent(params.ticketId ?? '');
  const [model, setModel] = useState<RadarTicketDetailModel | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    function sync(): void {
      setModel(buildRadarTicketDetail(ticketId));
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

  if (!model) {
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

  return <RadarTicketDetail model={model} />;
}
