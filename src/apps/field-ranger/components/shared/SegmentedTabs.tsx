'use client';

import styles from './SegmentedTabs.module.css';

export interface SegmentedTabItem {
  id: string;
  label: string;
  count?: number;
}

interface SegmentedTabsProps {
  items: SegmentedTabItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export function SegmentedTabs({ items, activeId, onChange }: SegmentedTabsProps) {
  return (
    <div className={styles.wrap} role="tablist">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === activeId}
          className={`${styles.tab} ${item.id === activeId ? styles.active : ''}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {item.count !== undefined && item.count > 0 ? (
            <span className={styles.badge}>{item.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}