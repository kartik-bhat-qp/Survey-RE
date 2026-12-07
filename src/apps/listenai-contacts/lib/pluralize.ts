/** §9.5 — correct singular/plural for count labels. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function listCountLabel(count: number): string {
  return pluralize(count, 'list');
}

export function contactCountLabel(count: number): string {
  return pluralize(count, 'contact');
}

export function customFieldCountLabel(count: number): string {
  return pluralize(count, 'custom field');
}

export function validContactCountLabel(count: number): string {
  return pluralize(count, 'valid contact');
}

export function duplicateCountLabel(count: number): string {
  return pluralize(count, 'duplicate');
}

export function invalidRowCountLabel(count: number): string {
  return pluralize(count, 'invalid row');
}

export function importContactsLabel(count: number): string {
  return `Import ${pluralize(count, 'Contact')}`;
}
