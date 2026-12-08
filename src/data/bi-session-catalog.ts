// Browser-session changes overlay the prototype fixtures, including deletions of seeded items.
type CatalogItem = { id: number; name: string };
type Entry<T> = T & { deleted?: true };

export function createBiSessionCatalog<T extends CatalogItem>(key: string, fixtures: T[]) {
  const changeEvent = `survey-re:catalog:${key}`;

  function snapshot(): string | null {
    try {
      return typeof window === 'undefined' ? null : window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function entries(raw: string | null): Entry<T>[] {
    if (raw === null) return [];
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || !value.every(item =>
      item && Number.isSafeInteger(item.id) && typeof item.name === 'string'
    )) throw new Error('Invalid saved catalog');
    return value;
  }

  function list(raw = snapshot()): T[] {
    if (raw === null) return fixtures;
    try {
      const changes = entries(raw);
      const changedIds = new Set(changes.map(item => item.id));
      return [...changes.filter(item => !item.deleted), ...fixtures.filter(item => !changedIds.has(item.id))];
    } catch {
      return fixtures;
    }
  }

  function write(changes: Entry<T>[]): boolean {
    try {
      const storage = window.sessionStorage;
      const ids = new Set(changes.map(item => item.id));
      const others = entries(storage.getItem(key)).filter(entry => !ids.has(entry.id));
      storage.setItem(key, JSON.stringify([...changes, ...others]));
      window.dispatchEvent(new Event(changeEvent));
      return true;
    } catch {
      return false;
    }
  }

  function subscribe(notify: () => void) {
    window.addEventListener(changeEvent, notify);
    window.addEventListener('storage', notify);
    return () => {
      window.removeEventListener(changeEvent, notify);
      window.removeEventListener('storage', notify);
    };
  }

  function save(item: T, deleted = false): boolean {
    return write([deleted ? { ...item, deleted: true } : item]);
  }

  return { snapshot, list, save, saveAll: (items: T[]) => write(items), subscribe };
}
