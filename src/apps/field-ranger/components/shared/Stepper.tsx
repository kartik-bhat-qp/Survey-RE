'use client';

import styles from './Stepper.module.css';

export type StepperStepState = 'completed' | 'active' | 'invalid' | 'pending';

export interface StepperStep {
  id: string;
  label: string;
  state: StepperStepState;
  stepNumber: number;
}

interface StepperProps {
  steps: StepperStep[];
  onStepClick?: (stepId: string, index: number) => void;
}

export function Stepper({ steps, onStepClick }: StepperProps) {
  return (
    <div className={styles.row} role="list">
      {steps.map((step, index) => {
        const stateClass =
          step.state === 'completed'
            ? styles.completed
            : step.state === 'active'
              ? styles.active
              : step.state === 'invalid'
                ? styles.invalid
                : '';

        const connectorDone =
          index > 0 &&
          (steps[index - 1].state === 'completed' || steps[index - 1].state === 'active') &&
          step.state !== 'pending';

        const symbol =
          step.state === 'completed' ? '✓' : step.state === 'invalid' ? '!' : step.stepNumber;

        const clickable = step.state === 'completed' && Boolean(onStepClick);

        return (
          <div key={step.id} style={{ display: 'contents' }}>
            {index > 0 ? (
              <div
                className={`${styles.connector} ${connectorDone ? styles.connectorDone : ''}`}
                aria-hidden
              />
            ) : null}
            <button
              type="button"
              role="listitem"
              className={`${styles.step} ${stateClass} ${clickable ? styles.clickable : ''}`}
              disabled={!clickable}
              onClick={() => {
                if (clickable) onStepClick?.(step.id, index);
              }}
            >
              <div className={styles.circle}>{symbol}</div>
              <div className={styles.label}>{step.label}</div>
            </button>
          </div>
        );
      })}
    </div>
  );
}
