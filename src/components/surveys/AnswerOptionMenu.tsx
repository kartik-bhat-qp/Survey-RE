'use client';

import dynamic from 'next/dynamic';
import styles from './AnswerOptionMenu.module.css';

const WuMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenu })),
  { ssr: false }
);

const WuMenuItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenuItem })),
  { ssr: false }
);

const WuMenuSeparatorItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenuSeparatorItem })),
  { ssr: false }
);

export type AnswerOptionMenuAction =
  | 'rich-content-editor'
  | 'dynamic-comment-box'
  | 'default-selected'
  | 'remove-option';

interface AnswerOptionMenuProps {
  onAction: (action: AnswerOptionMenuAction) => void;
  defaultSelected?: boolean;
  triggerClassName?: string;
}

function MenuItemWithIcon({
  iconClass,
  label,
  trailing,
  onSelect,
}: {
  iconClass: string;
  label: string;
  trailing?: React.ReactNode;
  onSelect: (event: Event) => void;
}) {
  return (
    <WuMenuItem onSelect={onSelect}>
      <span className={styles.menuItemContent}>
        <span className={`${iconClass} ${styles.menuItemIcon}`} aria-hidden />
        <span className={styles.menuItemLabel}>{label}</span>
        {trailing}
      </span>
    </WuMenuItem>
  );
}

export function AnswerOptionMenu({
  onAction,
  defaultSelected = false,
  triggerClassName,
}: AnswerOptionMenuProps) {
  return (
    <WuMenu
      Trigger={
        <button
          type="button"
          className={triggerClassName ?? styles.menuBtn}
          aria-label="Option actions"
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span className="wm-more-vert" aria-hidden />
        </button>
      }
      align="start"
    >
      <MenuItemWithIcon
        iconClass="wm-text-fields"
        label="Rich Content Editor"
        onSelect={(event) => {
          event.preventDefault();
          onAction('rich-content-editor');
        }}
      />
      <MenuItemWithIcon
        iconClass="wm-chat-bubble-outline"
        label="Dynamic Comment Box"
        trailing={<span className={`wm-chevron-right ${styles.menuItemChevron}`} aria-hidden />}
        onSelect={(event) => {
          event.preventDefault();
          onAction('dynamic-comment-box');
        }}
      />
      <MenuItemWithIcon
        iconClass={defaultSelected ? 'wm-check-box' : 'wm-check-box-outline-blank'}
        label="Default Selected"
        onSelect={(event) => {
          event.preventDefault();
          onAction('default-selected');
        }}
      />
      <WuMenuSeparatorItem />
      <MenuItemWithIcon
        iconClass="wm-delete"
        label="Remove Option"
        onSelect={(event) => {
          event.preventDefault();
          onAction('remove-option');
        }}
      />
    </WuMenu>
  );
}
