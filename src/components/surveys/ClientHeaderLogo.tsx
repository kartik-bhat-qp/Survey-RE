'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOrganizationClientLogo } from '@/hooks/useOrganizationClientLogo';
import { usePersistedState } from '@/hooks/usePersistedState';
import {
  ADMIN_SETTINGS_EVENT,
  ADMIN_SETTINGS_STORAGE_KEY,
  DEFAULT_ADMIN_SETTINGS,
  normalizeAdminSettings,
  type AdminSettingsDraft,
} from '@/data/mock-organization';
import styles from './ClientHeaderLogo.module.css';

const SWITCHER_LOGO = 'a.wu-switcher-logo';
const SWITCHER_SLOT = 'wu-w-[256px]';

export function ClientHeaderLogo() {
  const [logo] = useOrganizationClientLogo();
  const [settings, setSettings] = usePersistedState<AdminSettingsDraft>(
    ADMIN_SETTINGS_STORAGE_KEY,
    DEFAULT_ADMIN_SETTINGS
  );
  const [host, setHost] = useState<HTMLElement | null>(null);
  const dataUrl = logo?.dataUrl ?? '';
  const hideQuestionProLogo = normalizeAdminSettings(settings).disableQuestionProLogo;

  useEffect(() => {
    function onChange(event: Event) {
      setSettings(normalizeAdminSettings((event as CustomEvent<AdminSettingsDraft>).detail));
    }
    window.addEventListener(ADMIN_SETTINGS_EVENT, onChange);
    return () => window.removeEventListener(ADMIN_SETTINGS_EVENT, onChange);
  }, [setSettings]);

  useEffect(() => {
    let mark: HTMLElement | null = null;
    let slot: HTMLElement | null = null;

    const clearSlot = () => {
      slot?.classList.remove(styles.slot);
      slot = null;
    };

    const attach = () => {
      const next = document.querySelector(SWITCHER_LOGO);
      if (!(next instanceof HTMLElement)) return false;
      mark = next;
      const button = next.closest('button');
      const wrapper = button?.parentElement;
      mark.classList.toggle(styles.hideMark, hideQuestionProLogo);
      if (!dataUrl) {
        mark.classList.remove(styles.host);
        clearSlot();
        setHost(null);
        return true;
      }
      mark.classList.add(styles.host);
      if (wrapper instanceof HTMLElement && wrapper.classList.contains(SWITCHER_SLOT)) {
        slot = wrapper;
        slot.classList.add(styles.slot);
      }
      setHost(mark);
      return true;
    };

    const observer = new MutationObserver(() => {
      if (attach()) observer.disconnect();
    });

    if (!attach()) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      observer.disconnect();
      mark?.classList.remove(styles.host);
      mark?.classList.remove(styles.hideMark);
      clearSlot();
    };
  }, [dataUrl, hideQuestionProLogo]);

  if (!dataUrl || !host) return null;

  return createPortal(
    <span className={styles.pair}>
      <img src={dataUrl} alt="Client logo" className={styles.image} />
      <span className={styles.divider} aria-hidden />
    </span>,
    host
  );
}
