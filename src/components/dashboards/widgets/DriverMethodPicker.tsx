'use client';

import { useId } from 'react';
import { DRIVER_METHODS, type DriverMethod } from '@/data/driver-methods';
import styles from './DriverAnalysisWidget.module.css';

export function DriverMethodPicker({ method, onChange }: { method: DriverMethod; onChange: (method: DriverMethod) => void }) {
  const id = useId();
  return <div className={styles.methodPicker}>
    <label htmlFor={id}>Diagnosis method</label>
    <select id={id} value={method} aria-describedby={id + '-help'} onChange={event => onChange(event.target.value as DriverMethod)}>
      {Object.entries(DRIVER_METHODS).map(([value, option]) => <option key={value} value={value}>{option.name}</option>)}
    </select>
    <p id={id + '-help'}>{DRIVER_METHODS[method].help}</p>
    <small>Predict uses multiple linear regression for what-if estimates.</small>
  </div>;
}
