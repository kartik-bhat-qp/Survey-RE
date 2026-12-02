'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { useWickUILib } from '@/components/ui/useWickUILib';
import { useOrganizationClientLogo } from '@/hooks/useOrganizationClientLogo';
import {
  ADMIN_SETTINGS_ADMINISTRATOR,
  ADMIN_SETTINGS_REQUIREMENT_NOTE,
  APP_URL_SUFFIX,
  BACKGROUND_IMAGE_NOTE,
  BACKGROUND_IMAGE_OPTIONS,
  BRANDING_TYPE_OPTIONS,
  CLIENT_LOGO_ACCEPT,
  CLIENT_LOGO_MAX_BYTES,
  COBRANDED_LOGO_NOTE,
  SUB_ACCOUNT_LICENSE_OPTIONS,
  WALLET_INFRASTRUCTURE_NOTE,
  companySettingsOption,
  normalizeAdminSettings,
  type AdminSettingsDraft,
  type CompanySettingsOption,
  type OrganizationClientLogo,
} from '@/data/mock-organization';
import formStyles from './UpdateCompanySettingsModal.module.css';
import styles from './AdminSettingsModal.module.css';

interface AdminSettingsModalProps {
  open: boolean;
  draft: AdminSettingsDraft;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: AdminSettingsDraft) => void;
}

function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read that file.'));
    };
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminSettingsModal({
  open,
  draft,
  onOpenChange,
  onSave,
}: AdminSettingsModalProps) {
  const wick = useWickUILib();
  const { showToast } = useWuShowToast();
  const fieldId = useId();
  const logoRef = useRef<HTMLInputElement>(null);
  const backgroundRef = useRef<HTMLInputElement>(null);
  const [logo, setLogo] = useOrganizationClientLogo();
  const [form, setForm] = useState(() => normalizeAdminSettings(draft));
  const [draftLogo, setDraftLogo] = useState<OrganizationClientLogo | null>(logo);

  const draftRef = useRef(draft);
  const currentLogoRef = useRef(logo);
  draftRef.current = draft;
  currentLogoRef.current = logo;

  useEffect(() => {
    if (!open) return;
    setForm(normalizeAdminSettings(draftRef.current));
    setDraftLogo(currentLogoRef.current);
  }, [open]);

  if (!open || !wick) return null;

  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuButton, WuInput, WuSelect, WuToggle } =
    wick;

  function patch<K extends keyof AdminSettingsDraft>(key: K, value: AdminSettingsDraft[K]): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function selectOption(
    key: keyof AdminSettingsDraft,
    options: CompanySettingsOption[],
    item: CompanySettingsOption | CompanySettingsOption[] | null
  ): void {
    const next = Array.isArray(item) ? item[0] : item;
    if (!next || !options.some((option) => option.value === next.value)) return;
    patch(key, next.value);
  }

  async function acceptLogo(file: File | undefined): Promise<void> {
    if (!file) return;
    if (!CLIENT_LOGO_ACCEPT.includes(file.type as (typeof CLIENT_LOGO_ACCEPT)[number])) {
      showToast({ message: 'Use a PNG, JPG, WEBP, or SVG image', variant: 'error' });
      return;
    }
    if (file.size > CLIENT_LOGO_MAX_BYTES) {
      showToast({ message: 'Logo must be 2 MB or smaller', variant: 'error' });
      return;
    }
    try {
      const dataUrl = await readImageFile(file);
      setDraftLogo({ fileName: file.name, dataUrl });
    } catch {
      showToast({ message: 'Could not read that image', variant: 'error' });
    }
  }

  function handleSave(): void {
    if (!form.brandingType.trim() || !form.appUrl.trim()) {
      showToast({ message: ADMIN_SETTINGS_REQUIREMENT_NOTE, variant: 'error' });
      return;
    }
    const themeColor = /^#[0-9a-fA-F]{6}$/.test(form.themeColor)
      ? form.themeColor
      : '#0095dc';
    setLogo(draftLogo);
    onSave({ ...form, themeColor });
  }

  return (
    <WuModal
      open
      variant="action"
      size="lg"
      maxHeight="calc(100vh - 2rem)"
      allowExternalPortals
      className={styles.dialog}
      onOpenChange={onOpenChange}
    >
      <WuModalHeader className={formStyles.modalTitle}>Admin Settings</WuModalHeader>
      <WuModalContent className={formStyles.content}>
        <div className={formStyles.form}>
          <div className={formStyles.row}>
            <span className={formStyles.label}>Administrator</span>
            <span className={formStyles.staticValue}>{ADMIN_SETTINGS_ADMINISTRATOR}</span>
          </div>

          <div className={formStyles.row}>
            <span className={formStyles.label}>Branding Type</span>
            <div className={styles.medium}>
              <WuSelect
                data={BRANDING_TYPE_OPTIONS}
                accessorKey={{ value: 'value', label: 'label' }}
                value={companySettingsOption(BRANDING_TYPE_OPTIONS, form.brandingType)}
                onSelect={(item) => selectOption('brandingType', BRANDING_TYPE_OPTIONS, item)}
                variant="outlined"
                aria-label="Branding Type"
              />
            </div>
          </div>

          <div className={formStyles.row}>
            <label className={formStyles.label} htmlFor={`${fieldId}-app-url`}>
              APP URL 1
            </label>
            <div className={formStyles.workspace}>
              <WuInput
                id={`${fieldId}-app-url`}
                variant="outlined"
                value={form.appUrl}
                className={styles.appUrl}
                onChange={(event) => patch('appUrl', event.target.value)}
              />
              <span className={formStyles.suffix}>{APP_URL_SUFFIX}</span>
            </div>
          </div>

          <div className={styles.pairRow}>
            <div className={styles.toggleItem}>
              <span>Login Portal</span>
              <WuToggle
                checked={form.loginPortal}
                onChange={(checked) => patch('loginPortal', checked)}
                aria-label="Login Portal"
              />
            </div>
            <div className={styles.toggleItem}>
              <span>Sign ups from portal</span>
              <WuToggle
                checked={form.signupsFromPortal}
                onChange={(checked) => patch('signupsFromPortal', checked)}
                aria-label="Sign ups from portal"
              />
            </div>
          </div>

          <div className={styles.banner}>
            <span className={`wm-info ${styles.bannerIcon}`} aria-hidden />
            <p>
              Note: <strong>Both APP URL</strong> and <strong>Branding Type</strong> must be set to
              save changes
            </p>
          </div>

          <div className={formStyles.row}>
            <label className={formStyles.label} htmlFor={`${fieldId}-domain`}>
              Email Domain
            </label>
            <WuInput
              id={`${fieldId}-domain`}
              variant="outlined"
              value={form.emailDomain}
              onChange={(event) => patch('emailDomain', event.target.value)}
            />
          </div>

          <div className={formStyles.row}>
            <span className={formStyles.label}>Sub Account License</span>
            <div className={styles.medium}>
              <WuSelect
                data={SUB_ACCOUNT_LICENSE_OPTIONS}
                accessorKey={{ value: 'value', label: 'label' }}
                value={companySettingsOption(SUB_ACCOUNT_LICENSE_OPTIONS, form.subAccountLicense)}
                onSelect={(item) =>
                  selectOption('subAccountLicense', SUB_ACCOUNT_LICENSE_OPTIONS, item)
                }
                variant="outlined"
                aria-label="Sub Account License"
              />
            </div>
          </div>

          <div className={formStyles.row}>
            <label className={formStyles.label} htmlFor={`${fieldId}-signup-button`}>
              Sign Up Button Text
            </label>
            <WuInput
              id={`${fieldId}-signup-button`}
              variant="outlined"
              value={form.signUpButtonText}
              onChange={(event) => patch('signUpButtonText', event.target.value)}
            />
          </div>

          <div className={formStyles.row}>
            <label className={formStyles.label} htmlFor={`${fieldId}-signup-message`}>
              Sign Up Welcome Message
            </label>
            <WuInput
              id={`${fieldId}-signup-message`}
              variant="outlined"
              value={form.signUpWelcomeMessage}
              onChange={(event) => patch('signUpWelcomeMessage', event.target.value)}
            />
          </div>

          <div className={styles.tripleRow}>
            <div className={styles.toggleItem}>
              <span>Disable QuestionPro Header</span>
              <WuToggle
                checked={form.disableQuestionProHeader}
                onChange={(checked) => patch('disableQuestionProHeader', checked)}
                aria-label="Disable QuestionPro Header"
              />
            </div>
            <div className={styles.toggleItem}>
              <span>Disable QuestionPro Footer</span>
              <WuToggle
                checked={form.disableQuestionProFooter}
                onChange={(checked) => patch('disableQuestionProFooter', checked)}
                aria-label="Disable QuestionPro Footer"
              />
            </div>
            <div className={styles.toggleItem}>
              <span>Disable QuestionPro Logo</span>
              <WuToggle
                checked={form.disableQuestionProLogo}
                onChange={(checked) => patch('disableQuestionProLogo', checked)}
                aria-label="Disable QuestionPro Logo"
              />
            </div>
          </div>

          <div className={formStyles.row}>
            <span className={formStyles.label}>Client Logo</span>
            <div className={formStyles.logoRow}>
              {draftLogo ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={draftLogo.dataUrl} alt="" className={styles.logoPreview} />
                  <span className={styles.fileName}>{draftLogo.fileName}</span>
                  <button type="button" className={styles.remove} onClick={() => setDraftLogo(null)}>
                    Remove
                  </button>
                </>
              ) : null}
              <input
                ref={logoRef}
                className={formStyles.fileInput}
                type="file"
                accept={CLIENT_LOGO_ACCEPT.join(',')}
                aria-label="Upload client logo"
                onChange={(event) => {
                  void acceptLogo(event.target.files?.[0]);
                  event.target.value = '';
                }}
              />
              <button type="button" className={formStyles.upload} onClick={() => logoRef.current?.click()}>
                <span className="wm-upload-file" aria-hidden />
                Upload File
              </button>
            </div>
          </div>
          <p className={formStyles.note}>{COBRANDED_LOGO_NOTE}</p>

          <div className={formStyles.row}>
            <span className={formStyles.label}>Background Image</span>
            <div className={formStyles.logoRow}>
              <div className={styles.medium}>
                <WuSelect
                  data={BACKGROUND_IMAGE_OPTIONS}
                  accessorKey={{ value: 'value', label: 'label' }}
                  value={companySettingsOption(BACKGROUND_IMAGE_OPTIONS, form.backgroundImage)}
                  onSelect={(item) =>
                    selectOption('backgroundImage', BACKGROUND_IMAGE_OPTIONS, item)
                  }
                  variant="outlined"
                  aria-label="Background Image"
                />
              </div>
              <input
                ref={backgroundRef}
                className={formStyles.fileInput}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Upload background image"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (!file) return;
                  patch('backgroundFileName', file.name);
                  showToast({ message: `${file.name} selected`, variant: 'success' });
                }}
              />
              <button
                type="button"
                className={formStyles.upload}
                onClick={() => backgroundRef.current?.click()}
              >
                <span className="wm-upload-file" aria-hidden />
                Upload File
              </button>
              {form.backgroundFileName ? (
                <span className={styles.fileName}>{form.backgroundFileName}</span>
              ) : null}
            </div>
          </div>
          <p className={formStyles.note}>{BACKGROUND_IMAGE_NOTE}</p>

          <div className={formStyles.row}>
            <label className={formStyles.label} htmlFor={`${fieldId}-theme`}>
              Theme Color
            </label>
            <div className={styles.colorField}>
              <input
                type="color"
                className={styles.swatch}
                value={/^#[0-9a-fA-F]{6}$/.test(form.themeColor) ? form.themeColor : '#0095dc'}
                aria-label="Theme color swatch"
                onChange={(event) => patch('themeColor', event.target.value)}
              />
              <input
                id={`${fieldId}-theme`}
                className={styles.hex}
                value={form.themeColor}
                onChange={(event) => patch('themeColor', event.target.value)}
              />
            </div>
          </div>

          <div className={`${formStyles.row} ${formStyles.textareaRow}`}>
            <label className={formStyles.label} htmlFor={`${fieldId}-welcome`}>
              Welcome HTML
            </label>
            <textarea
              id={`${fieldId}-welcome`}
              className={formStyles.textarea}
              value={form.welcomeHtml}
              onChange={(event) => patch('welcomeHtml', event.target.value)}
            />
          </div>

          <div className={styles.tripleRow}>
            <div className={styles.toggleItem}>
              <span>Disable Elasticsearch</span>
              <WuToggle
                checked={form.disableElasticsearch}
                onChange={(checked) => patch('disableElasticsearch', checked)}
                aria-label="Disable Elasticsearch"
              />
            </div>
            <div className={styles.toggleItem}>
              <span>Disable Scripts</span>
              <WuToggle
                checked={form.disableScripts}
                onChange={(checked) => patch('disableScripts', checked)}
                aria-label="Disable Scripts"
              />
            </div>
            <div className={styles.toggleItem}>
              <span>Legacy reports</span>
              <WuToggle
                checked={form.legacyReports}
                onChange={(checked) => patch('legacyReports', checked)}
                aria-label="Legacy reports"
              />
            </div>
          </div>

          <hr className={styles.rule} />

          <div className={styles.walletRow}>
            <span className={styles.walletLabel}>Multiple Wallet Infrastructure</span>
            <WuToggle
              checked={form.multipleWalletInfrastructure}
              onChange={(checked) => patch('multipleWalletInfrastructure', checked)}
              aria-label="Multiple Wallet Infrastructure"
            />
          </div>
          <p className={styles.walletNote}>{WALLET_INFRASTRUCTURE_NOTE}</p>
        </div>
      </WuModalContent>
      <WuModalFooter>
        <WuButton onClick={handleSave}>Save</WuButton>
      </WuModalFooter>
    </WuModal>
  );
}
