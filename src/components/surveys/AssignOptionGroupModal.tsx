'use client';

import { useEffect, useMemo, useState } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { useWickUILib } from '@/components/ui/useWickUILib';
import styles from './AssignOptionGroupModal.module.css';

export interface AssignOptionGroupOption {
  id: string;
  label: string;
  groupLabel?: string;
}

export interface AssignOptionGroupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-filled group name when editing an existing group; empty for a new group. */
  initialGroupLabel?: string;
  /** Option that opened the menu — always starts checked for a new group. */
  focusOptionId?: string;
  options: AssignOptionGroupOption[];
  onSave: (payload: { groupLabel: string; optionIds: string[] }) => void;
}

export function AssignOptionGroupModal({
  open,
  onOpenChange,
  initialGroupLabel = '',
  focusOptionId,
  options,
  onSave,
}: AssignOptionGroupModalProps) {
  const wick = useWickUILib();
  const { showToast } = useWuShowToast();
  const [groupLabel, setGroupLabel] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const initialSelectedIds = useMemo(() => {
    const existingGroup = initialGroupLabel.trim();
    if (existingGroup) {
      return options
        .filter((option) => option.groupLabel?.trim() === existingGroup)
        .map((option) => option.id);
    }
    return focusOptionId ? [focusOptionId] : [];
  }, [focusOptionId, initialGroupLabel, options]);

  useEffect(() => {
    if (!open) return;
    setGroupLabel(initialGroupLabel.trim());
    setSelectedIds(initialSelectedIds);
  }, [open, initialGroupLabel, initialSelectedIds]);

  const allSelected =
    options.length > 0 && selectedIds.length === options.length;
  const canSave = groupLabel.trim().length > 0 && selectedIds.length > 0;

  function toggleOption(optionId: string): void {
    setSelectedIds((prev) =>
      prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId]
    );
  }

  function handleSelectAll(): void {
    setSelectedIds(allSelected ? [] : options.map((option) => option.id));
  }

  function handleSave(): void {
    const nextLabel = groupLabel.trim();
    if (!nextLabel) {
      showToast({ message: 'Enter a group name', variant: 'error' });
      return;
    }
    if (selectedIds.length === 0) {
      showToast({ message: 'Select at least one option', variant: 'error' });
      return;
    }
    onSave({ groupLabel: nextLabel, optionIds: selectedIds });
    onOpenChange(false);
  }

  if (!open || !wick) {
    return null;
  }

  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuButton, WuInput } =
    wick;
  const isEditing = Boolean(initialGroupLabel.trim());

  return (
    <WuModal open onOpenChange={onOpenChange} size="md" variant="action">
      <WuModalHeader className={styles.modalTitle}>
        {isEditing ? 'Edit option group' : 'Create option group'}
      </WuModalHeader>
      <WuModalContent>
        <div className={styles.content}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Group name</span>
            <WuInput
              value={groupLabel}
              onChange={(event) => setGroupLabel(event.target.value)}
              placeholder="e.g. Online"
              aria-label="Group name"
            />
          </label>

          <div className={styles.optionsHeader}>
            <p className={styles.fieldLabel}>Assign options</p>
            <button
              type="button"
              className={styles.selectAllLink}
              onClick={handleSelectAll}
            >
              {allSelected ? 'Clear all' : 'Select all'}
            </button>
          </div>

          <ul className={styles.optionList}>
            {options.map((option) => {
              const checked = selectedIds.includes(option.id);
              const otherGroup =
                option.groupLabel?.trim() &&
                option.groupLabel.trim() !== groupLabel.trim()
                  ? option.groupLabel.trim()
                  : undefined;
              return (
                <li key={option.id}>
                  <label className={styles.optionRow}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOption(option.id)}
                    />
                    <span className={styles.optionLabel}>{option.label}</span>
                    {otherGroup ? (
                      <span className={styles.otherGroupBadge}>{otherGroup}</span>
                    ) : null}
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </WuModalContent>
      <WuModalFooter>
        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.cancelLink}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </button>
          <WuButton onClick={handleSave} disabled={!canSave}>
            {isEditing ? 'Save group' : 'Create group'}
          </WuButton>
        </div>
      </WuModalFooter>
    </WuModal>
  );
}
