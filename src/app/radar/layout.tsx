'use client';

import dynamic from 'next/dynamic';
import { useMounted } from '@/hooks/useMounted';

const WuToast = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToast })),
  { ssr: false }
);

export default function RadarLayout({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#f3f4f6]">
      {mounted ? <WuToast /> : null}
      {children}
    </div>
  );
}
