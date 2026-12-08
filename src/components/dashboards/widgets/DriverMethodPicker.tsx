'use client';

import { useId } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import dynamic from 'next/dynamic';
import { DRIVER_METHODS, type DriverMethod } from '@/data/driver-methods';
import styles from './DriverAnalysisWidget.module.css';

const WuSelect = dynamic(() => import('@npm-questionpro/wick-ui-lib').then(module => module.WuSelect), { ssr: false });

const methodOptions = (Object.keys(DRIVER_METHODS) as DriverMethod[]).map(value => ({
  value, label: DRIVER_METHODS[value].name,
}));

export function DriverMethodPicker({ method, onChange }: { method: DriverMethod; onChange: (method: DriverMethod) => void }) {
  const id = useId();
  return <div className={styles.methodPicker}>
    <div className={styles.methodLabel}>
      <label htmlFor={id}>Diagnosis method</label>
      <Tooltip.Provider delayDuration={150}><Tooltip.Root>
        <Tooltip.Trigger asChild><button type="button" aria-label={`About ${DRIVER_METHODS[method].name}`}><span className="wm-info" aria-hidden="true" /></button></Tooltip.Trigger>
        <Tooltip.Portal><Tooltip.Content className={styles.questionTooltip} side="top" sideOffset={4}>{DRIVER_METHODS[method].help}</Tooltip.Content></Tooltip.Portal>
      </Tooltip.Root></Tooltip.Provider>
    </div>
    <WuSelect
      id={id}
      aria-label="Diagnosis method"
      variant="outlined"
      data={methodOptions}
      accessorKey={{ value: 'value', label: 'label' }}
      value={methodOptions.find(option => option.value === method)}
      onSelect={option => {
        if (option && !Array.isArray(option)) onChange((option as typeof methodOptions[number]).value);
      }}
    />
  </div>;
}
