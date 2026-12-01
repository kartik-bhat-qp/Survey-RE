'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

type WickModule = typeof import('@npm-questionpro/wick-ui-lib');

function wickComponent<K extends keyof WickModule>(exportName: K) {
  return dynamic(
    () =>
      import('@npm-questionpro/wick-ui-lib').then((m) => ({
        default: m[exportName] as ComponentType<Record<string, unknown>>,
      })),
    { ssr: false }
  );
}

export const WuButton = wickComponent('WuButton');
export const WuHeading = wickComponent('WuHeading');
export const WuText = wickComponent('WuText');
export const WuLoader = wickComponent('WuLoader');
export const WuModal = wickComponent('WuModal');
export const WuModalHeader = wickComponent('WuModalHeader');
export const WuModalContent = wickComponent('WuModalContent');
export const WuModalFooter = wickComponent('WuModalFooter');
export const WuModalClose = wickComponent('WuModalClose');

export { useWuShowToast } from '@npm-questionpro/wick-ui-lib';