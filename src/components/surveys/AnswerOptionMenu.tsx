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

const WuSubMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSubMenu })),
  { ssr: false }
);

export type AnswerOptionMenuAction =
  | 'rich-content-editor'
  | 'dynamic-comment-box-enable'
  | 'dynamic-comment-box-remove'
  | 'open-group-editor'
  | 'remove-group'
  | 'exclusive'
  | 'default-selected'
  | 'remove-option';

interface AnswerOptionMenuProps {
  onAction: (action: AnswerOptionMenuAction, payload?: { groupLabel?: string }) => void;
  defaultSelected?: boolean;
  /** Radio-style exclusive answer (multi-select only). */
  exclusive?: boolean;
  /** Show Exclusive toggle — typically only for Select Many / image select many. */
  showExclusive?: boolean;
  dynamicCommentEnabled?: boolean;
  currentGroupLabel?: string;
  availableGroups?: string[];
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
  exclusive = false,
  showExclusive = false,
  dynamicCommentEnabled = false,
  currentGroupLabel,
  availableGroups = [],
  triggerClassName,
}: AnswerOptionMenuProps) {
  const groups = availableGroups.filter((group) => group.trim().length > 0);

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
      <WuSubMenu
        Label={
          <span className={styles.menuItemContent}>
            <span className={`wm-chat-bubble-outline ${styles.menuItemIcon}`} aria-hidden />
            <span className={styles.menuItemLabel}>Dynamic Comment Box</span>
          </span>
        }
        position={{ side: 'right', align: 'start' }}
      >
        <WuMenuItem
          onSelect={(event) => {
            event.preventDefault();
            onAction('dynamic-comment-box-enable');
          }}
        >
          <span className={styles.menuItemContent}>
            <span className={`wm-chat ${styles.menuItemIcon}`} aria-hidden />
            <span className={styles.menuItemLabel}>
              {dynamicCommentEnabled ? 'Update Comment Box' : 'Add Comment Box'}
            </span>
          </span>
        </WuMenuItem>
        <WuMenuItem
          disabled={!dynamicCommentEnabled}
          onSelect={(event) => {
            event.preventDefault();
            onAction('dynamic-comment-box-remove');
          }}
        >
          <span className={styles.menuItemContent}>
            <span className={`wm-delete ${styles.menuItemIcon}`} aria-hidden />
            <span className={styles.menuItemLabel}>Remove Comment Box</span>
          </span>
        </WuMenuItem>
      </WuSubMenu>
      <WuSubMenu
        Label={
          <span className={styles.menuItemContent}>
            <span className={`wm-folder ${styles.menuItemIcon}`} aria-hidden />
            <span className={styles.menuItemLabel}>Assign Group</span>
          </span>
        }
        position={{ side: 'right', align: 'start' }}
      >
        {groups.map((group) => (
          <WuMenuItem
            key={group}
            onSelect={(event) => {
              event.preventDefault();
              onAction('open-group-editor', { groupLabel: group });
            }}
          >
            <span className={styles.menuItemContent}>
              <span
                className={`${
                  currentGroupLabel === group ? 'wm-check' : 'wm-folder-open'
                } ${styles.menuItemIcon}`}
                aria-hidden
              />
              <span className={styles.menuItemLabel}>{group}</span>
            </span>
          </WuMenuItem>
        ))}
        <WuMenuItem
          onSelect={(event) => {
            event.preventDefault();
            onAction('open-group-editor');
          }}
        >
          <span className={styles.menuItemContent}>
            <span className={`wm-add ${styles.menuItemIcon}`} aria-hidden />
            <span className={styles.menuItemLabel}>New group…</span>
          </span>
        </WuMenuItem>
        <WuMenuItem
          disabled={!currentGroupLabel}
          onSelect={(event) => {
            event.preventDefault();
            onAction('remove-group');
          }}
        >
          <span className={styles.menuItemContent}>
            <span className={`wm-close ${styles.menuItemIcon}`} aria-hidden />
            <span className={styles.menuItemLabel}>Remove from group</span>
          </span>
        </WuMenuItem>
      </WuSubMenu>
      {showExclusive ? (
        <MenuItemWithIcon
          iconClass={
            exclusive ? 'wm-radio-button-checked' : 'wm-radio-button-unchecked'
          }
          label="Exclusive"
          onSelect={(event) => {
            event.preventDefault();
            onAction('exclusive');
          }}
        />
      ) : null}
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
