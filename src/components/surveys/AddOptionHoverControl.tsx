'use client';

import styles from './AddOptionHoverControl.module.css';

export interface AddOptionHoverControlProps {
  onAddOption: () => void;
  onAddOther: () => void;
  onAddNa: () => void;
  hasOther?: boolean;
  hasNa?: boolean;
  className?: string;
}

export function AddOptionHoverControl({
  onAddOption,
  onAddOther,
  onAddNa,
  hasOther = false,
  hasNa = false,
  className,
}: AddOptionHoverControlProps) {
  return (
    <div className={`${styles.root} ${className ?? ''}`.trim()}>
      <button
        type="button"
        className={styles.idleBtn}
        aria-label="Add option"
        onClick={onAddOption}
      >
        <span className="wm-add" aria-hidden />
      </button>

      <div className={styles.hoverBar} role="group" aria-label="Add answer option">
        <button type="button" className={styles.optionBtn} onClick={onAddOption}>
          <span className={`wm-add ${styles.optionPlus}`} aria-hidden />
          Option
        </button>
        <button
          type="button"
          className={styles.specialBtn}
          onClick={onAddOther}
          disabled={hasOther}
          title={hasOther ? 'Other is already added' : 'Add Other'}
        >
          Other
        </button>
        <button
          type="button"
          className={styles.specialBtn}
          onClick={onAddNa}
          disabled={hasNa}
          title={hasNa ? 'N/A is already added' : 'Add N/A'}
        >
          N/A
        </button>
      </div>
    </div>
  );
}
