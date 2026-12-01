'use client';

import { useCallback, useState, type DragEvent } from 'react';
import {
  getOptionBlockRange,
  moveOptionRange,
} from '@/data/mock-option-groups';
import type { SurveyQuestionOption } from '@/data/mock-survey-detail';

type DragPayload = {
  start: number;
  end: number;
};

export function useAnswerOptionReorder(
  options: SurveyQuestionOption[],
  onReorder: (next: SurveyQuestionOption[]) => void
) {
  const [dragRange, setDragRange] = useState<DragPayload | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const clearDrag = useCallback(() => {
    setDragRange(null);
    setDropIndex(null);
  }, []);

  const handleDragStart = useCallback(
    (event: DragEvent, index: number, moveWholeGroup: boolean) => {
      const range = getOptionBlockRange(options, index, moveWholeGroup);
      setDragRange(range);
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData(
        'application/x-option-range',
        JSON.stringify(range)
      );
      event.dataTransfer.setData('text/plain', String(index));
    },
    [options]
  );

  const handleDragOver = useCallback((event: DragEvent, index: number) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDropIndex((prev) => (prev === index ? prev : index));
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent, toIndex: number) => {
      event.preventDefault();
      let range = dragRange;
      if (!range) {
        try {
          range = JSON.parse(
            event.dataTransfer.getData('application/x-option-range')
          ) as DragPayload;
        } catch {
          const from = Number(event.dataTransfer.getData('text/plain'));
          if (!Number.isFinite(from)) {
            clearDrag();
            return;
          }
          range = { start: from, end: from };
        }
      }
      if (!range) {
        clearDrag();
        return;
      }
      const next = moveOptionRange(options, range.start, range.end, toIndex);
      if (next !== options) {
        onReorder(next);
      }
      clearDrag();
    },
    [clearDrag, dragRange, onReorder, options]
  );

  return {
    dragRange,
    dropIndex,
    handleDragStart,
    handleDragOver,
    handleDrop,
    clearDrag,
    isIndexDragging: (index: number) =>
      Boolean(dragRange && index >= dragRange.start && index <= dragRange.end),
    isDropTarget: (index: number) =>
      dropIndex === index &&
      Boolean(
        dragRange && (index < dragRange.start || index > dragRange.end)
      ),
  };
}
