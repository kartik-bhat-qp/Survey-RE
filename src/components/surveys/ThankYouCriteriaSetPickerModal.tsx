'use client';

import { useMemo, useState } from 'react';
import { useWickUILib } from '@/components/ui/useWickUILib';
import {
  MOCK_EXISTING_CRITERIA,
  type ExistingCriteriaTemplate,
} from '@/data/mock-existing-criteria';
import styles from './ThankYouCriteriaSetPickerModal.module.css';

interface ThankYouCriteriaSetPickerModalProps {
  usedCriteriaNames: string[];
  onOpenChange: (open: boolean) => void;
  onSelect: (template: ExistingCriteriaTemplate) => void;
  onCreateNew: () => void;
}

export function ThankYouCriteriaSetPickerModal({
  usedCriteriaNames,
  onOpenChange,
  onSelect,
  onCreateNew,
}: ThankYouCriteriaSetPickerModalProps) {
  const wick = useWickUILib();
  const [selectedId, setSelectedId] = useState('');

  const available = useMemo(() => {
    const used = new Set(usedCriteriaNames.map((name) => name.toLowerCase()));
    return MOCK_EXISTING_CRITERIA.filter((template) => !used.has(template.name.toLowerCase()));
  }, [usedCriteriaNames]);

  if (!wick) return null;

  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuModalClose, WuButton } = wick;
  const selected = available.find((template) => template.id === selectedId) ?? null;

  return (
    <WuModal open onOpenChange={onOpenChange} variant="action" size="md">
      <WuModalHeader>Add criteria-based messages</WuModalHeader>
      <WuModalContent>
        <p className={styles.hint}>
          Choose when respondents should see a different thank you, terminate, and over-quota
          message. Example: Male and India.
        </p>
        {available.length === 0 ? (
          <p className={styles.empty}>All saved criteria already have message sets.</p>
        ) : (
          <ul className={styles.list}>
            {available.map((template) => {
              const checked = selectedId === template.id;
              return (
                <li key={template.id}>
                  <label className={checked ? `${styles.item} ${styles.itemActive}` : styles.item}>
                    <input
                      type="radio"
                      name="thank-you-criteria"
                      checked={checked}
                      onChange={() => setSelectedId(template.id)}
                    />
                    <span className={styles.itemCopy}>
                      <span className={styles.itemName}>{template.name}</span>
                      <span className={styles.itemSummary}>{template.summary}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <button
          type="button"
          className={styles.createLink}
          onClick={() => {
            onOpenChange(false);
            onCreateNew();
          }}
        >
          <span className="wm-add" aria-hidden />
          Create new criteria
        </button>
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Cancel</WuModalClose>
        <WuButton
          disabled={!selected}
          onClick={() => {
            if (!selected) return;
            onSelect(selected);
          }}
        >
          Add message set
        </WuButton>
      </WuModalFooter>
    </WuModal>
  );
}
