'use client';

import styles from './UnderlineTabs.module.css';

export interface UnderlineTabItem {
  id: string;
  label: string;
}

interface UnderlineTabsProps {
  items: UnderlineTabItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export function UnderlineTabs({ items, activeId, onChange }: UnderlineTabsProps) {
  return (
    <nav className={styles.nav} aria-label="Tabs">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`${styles.tab} ${item.id === activeId ? styles.active : ''}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}