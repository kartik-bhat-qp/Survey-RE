'use client';

import dynamic from 'next/dynamic';

const FieldRangerApp = dynamic(
  () => import('@field-ranger/FieldRangerApp').then((m) => ({ default: m.default })),
  { ssr: false, loading: () => <div style={{ minHeight: '100vh', background: '#f3f3f3' }} /> }
);

export default function FieldRangerCatchAllPage() {
  return <FieldRangerApp />;
}
