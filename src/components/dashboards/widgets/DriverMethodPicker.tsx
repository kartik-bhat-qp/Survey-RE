'use client';

import { useId } from 'react';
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
    <label htmlFor={id}>Diagnosis method</label>
    <WuSelect
      id={id}
      aria-label="Diagnosis method"
      aria-describedby={id + '-help'}
      variant="outlined"
      data={methodOptions}
      accessorKey={{ value: 'value', label: 'label' }}
      value={methodOptions.find(option => option.value === method)}
      onSelect={option => {
        if (option && !Array.isArray(option)) onChange((option as typeof methodOptions[number]).value);
      }}
    />
    <p id={id + '-help'}>{DRIVER_METHODS[method].help}</p>
    <small>Predict uses multiple linear regression for what-if estimates.</small>
  </div>;
}
