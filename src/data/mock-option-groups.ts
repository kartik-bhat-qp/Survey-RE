import type { SurveyQuestionOption } from '@/data/mock-survey-detail';

/** Bulk-edit / display marker: a line like `[Online]` starts an option group. */
export const OPTION_GROUP_HEADER_PATTERN = /^\[(.+)\]$/;

export interface BulkEditOptionLine {
  label: string;
  groupLabel?: string;
}

export function isOptionGroupHeaderLine(line: string): boolean {
  return OPTION_GROUP_HEADER_PATTERN.test(line.trim());
}

export function parseOptionGroupHeader(line: string): string | null {
  const match = line.trim().match(OPTION_GROUP_HEADER_PATTERN);
  const name = match?.[1]?.trim();
  return name ? name : null;
}

/** Turn stored options into bulk-edit text, inserting `[Group]` headers when the group changes. */
export function serializeOptionsForBulkEdit(
  options: Array<Pick<SurveyQuestionOption, 'label' | 'groupLabel'>>,
  toPlainText: (label: string) => string = (label) => label
): string {
  const lines: string[] = [];
  let activeGroup: string | undefined;

  for (const option of options) {
    const group = option.groupLabel?.trim() || undefined;
    if (group && group !== activeGroup) {
      lines.push(`[${group}]`);
      activeGroup = group;
    } else if (!group && activeGroup) {
      activeGroup = undefined;
    }
    lines.push(toPlainText(option.label));
  }

  return lines.join('\n');
}

/** Parse bulk-edit lines; `[Name]` headers assign `groupLabel` to following options. */
export function parseBulkEditOptionLines(rawLines: string[]): BulkEditOptionLine[] {
  const result: BulkEditOptionLine[] = [];
  let activeGroup: string | undefined;

  for (const raw of rawLines) {
    const line = raw.trim();
    if (!line) continue;

    const header = parseOptionGroupHeader(line);
    if (header) {
      activeGroup = header;
      continue;
    }

    result.push({
      label: line,
      groupLabel: activeGroup,
    });
  }

  return result;
}

export function uniqueOptionGroupLabels(
  options: Array<Pick<SurveyQuestionOption, 'groupLabel'>>
): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const option of options) {
    const group = option.groupLabel?.trim();
    if (!group || seen.has(group)) continue;
    seen.add(group);
    labels.push(group);
  }
  return labels;
}

/** Contiguous index range for a single option or its whole group block. */
export function getOptionBlockRange(
  options: Array<Pick<SurveyQuestionOption, 'groupLabel'>>,
  index: number,
  moveWholeGroup: boolean
): { start: number; end: number } {
  if (!moveWholeGroup) {
    return { start: index, end: index };
  }
  const group = options[index]?.groupLabel?.trim();
  if (!group) {
    return { start: index, end: index };
  }
  let start = index;
  let end = index;
  while (start > 0 && options[start - 1]?.groupLabel?.trim() === group) {
    start -= 1;
  }
  while (end < options.length - 1 && options[end + 1]?.groupLabel?.trim() === group) {
    end += 1;
  }
  return { start, end };
}

/**
 * Move a contiguous option range so it starts at `toIndex` in the resulting array.
 * `toIndex` is interpreted in the list before removal (drop target index).
 */
export function moveOptionRange<T>(
  options: T[],
  fromStart: number,
  fromEnd: number,
  toIndex: number
): T[] {
  if (
    fromStart < 0 ||
    fromEnd < fromStart ||
    fromEnd >= options.length ||
    toIndex < 0 ||
    toIndex >= options.length
  ) {
    return options;
  }
  if (toIndex >= fromStart && toIndex <= fromEnd) {
    return options;
  }

  const next = [...options];
  const block = next.splice(fromStart, fromEnd - fromStart + 1);
  const insertAt = toIndex > fromEnd ? toIndex - block.length + 1 : toIndex;
  next.splice(Math.max(0, insertAt), 0, ...block);
  return next;
}
