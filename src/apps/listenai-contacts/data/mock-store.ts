import { createInitialState, DEMO_USER } from '@listenai-contacts/data/mock-seed';
import type { ListenAiContactsState } from '@listenai-contacts/types/models';

let state: ListenAiContactsState = createInitialState();
const listeners = new Set<() => void>();

export function getState(): ListenAiContactsState {
  return state;
}

export function getDemoUser() {
  return DEMO_USER;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function mutate(updater: (draft: ListenAiContactsState) => void): void {
  updater(state);
  emit();
}

export function replaceState(next: ListenAiContactsState): void {
  state = next;
  emit();
}

export function resetStore(): void {
  state = createInitialState();
  emit();
}

export function syncListCounts(listId: string): void {
  const list = state.lists.find((item) => item.id === listId);
  if (!list) return;
  list.contactCount = state.contacts.filter((c) => c.contactListId === listId).length;
  list.customFieldCount = state.fields.filter((f) => f.contactListId === listId).length;
  list.updatedAt = new Date().toISOString();
}

let idCounter = 1000;

export function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}
