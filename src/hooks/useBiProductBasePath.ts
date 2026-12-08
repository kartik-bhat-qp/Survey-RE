'use client';

import { usePathname } from 'next/navigation';
import { getSectionBasePath } from '@/lib/section-base-path';

export {
  BI_PRODUCT_PREFIXES,
  type BiProductPrefix,
  getSectionBasePath as getBiProductBasePath,
  withSectionBasePath as withBiProductBasePath,
} from '@/lib/section-base-path';

export function useBiProductBasePath(): string {
  return getSectionBasePath(usePathname());
}
