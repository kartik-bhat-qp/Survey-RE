export type SurveyLayoutId = 'classic' | 'focus' | 'visual' | 'accessible' | 'retro';
export type SurveyDesignPanelTabId = 'themes' | 'customize' | 'settings';
export type SurveyDesignPreviewDevice = 'desktop' | 'tablet' | 'mobile';

export interface SurveyLayoutOption {
  id: SurveyLayoutId;
  label: string;
  description: string;
  icon: string;
  sunsetting?: boolean;
  /** Icon shown on the Leaving Soon badge. Defaults to wm-hourglass-empty. */
  sunsetIcon?: string;
}

export interface SurveyDesignTheme {
  id: string;
  label: string;
  backgroundColor: string;
  accentColor: string;
  headerColor: string;
  buttonColor: string;
  optionAccentColor: string;
}

export type SurveyDesignFontFamily = 'fira-sans' | 'inter' | 'roboto' | 'georgia';
export type SurveyDesignFontWeight = 'regular' | 'medium' | 'semibold' | 'bold';
export type SurveyDesignPresetId = 'survey-customized' | 'default' | 'brand';

export interface SurveyDesignTypographyStyle {
  color: string;
  weight: SurveyDesignFontWeight;
  sizePx: number;
}

export interface SurveyDesignCustomizeSettings {
  /** @deprecated kept for older persisted drafts; ignored by Customize UI */
  backgroundStyle: 'solid' | 'gradient' | 'pattern';
  /** @deprecated use showProgressBarColor; progress visibility stays on */
  showProgressBar: boolean;
  presetId: SurveyDesignPresetId;
  customCssEnabled: boolean;
  customCss: string;
  themeColor: string;
  logoBackground: string;
  titleBackground: string;
  surveyBackground: string;
  surveyBackgroundImage?: string;
  contentArea: string;
  answerHover: string;
  submitButton: string;
  progressBar: string;
  fontFamily: SurveyDesignFontFamily;
  title: SurveyDesignTypographyStyle;
  question: SurveyDesignTypographyStyle;
  answer: SurveyDesignTypographyStyle;
  buttonText: SurveyDesignTypographyStyle;
  validationMessage: SurveyDesignTypographyStyle;
}

export interface SurveyDesignBehaviorSettings {
  showQuestionNumbers: boolean;
  showRequiredIndicator: boolean;
  allowBackNavigation: boolean;
}

export interface SurveyDesignSettings {
  layout: SurveyLayoutId;
  panelTab: SurveyDesignPanelTabId;
  selectedThemeId: string;
  customize: SurveyDesignCustomizeSettings;
  behavior: SurveyDesignBehaviorSettings;
}

export const SURVEY_DESIGN_PREVIEW = {
  surveyTitle: 'Satisfaction Survey',
  questionText: 'Do you like ice cream?',
  options: ['Yes', 'No'] as const,
};

export const SURVEY_LAYOUT_OPTIONS: SurveyLayoutOption[] = [
  {
    id: 'classic',
    label: 'Classic',
    description: 'All questions on one scrollable page',
    icon: 'wm-view-list',
  },
  {
    id: 'focus',
    label: 'Focus',
    description: 'One question per page',
    icon: 'wm-filter-center-focus',
    sunsetting: true,
  },
  {
    id: 'visual',
    label: 'Visual',
    description: 'Image-forward layout with large visuals',
    icon: 'wm-palette',
    sunsetting: true,
  },
  {
    id: 'accessible',
    label: 'Accessible',
    description: 'High-contrast layout optimized for accessibility',
    icon: 'wm-accessibility-new',
  },
  {
    id: 'retro',
    label: 'Retro',
    description: 'Opinium-style card with progress and option rows',
    icon: 'wm-history',
  },
];

export const SURVEY_DESIGN_PREVIEW_RETRO = {
  questionText: 'Are you ...',
  options: ['Male', 'Female', 'Other', 'Prefer not to say'] as const,
  progressPercent: 21,
};

export const SURVEY_DESIGN_PRESET_OPTIONS = [
  { value: 'survey-customized', label: 'Survey Customized' },
  { value: 'default', label: 'Default' },
  { value: 'brand', label: 'Brand' },
] as const;

export const SURVEY_DESIGN_FONT_WEIGHT_OPTIONS = [
  { value: 'regular', label: 'Regular' },
  { value: 'medium', label: 'Medium' },
  { value: 'semibold', label: 'SemiBold' },
  { value: 'bold', label: 'Bold' },
] as const;

export const SURVEY_LAYOUT_RETIRING_NOTICE = {
  title: 'Deprecating after 12/31/2026',
  body: 'This mode will not be available after 12/31/2026. Existing surveys will not be impacted with this change.',
};

export const LEAVING_SOON_NOTICE = {
  title: 'Leaving Soon',
  body: 'This mode will not be available after 12/31/2026. Existing surveys will not be impacted with this change.',
  learnMoreLabel: 'Learn More',
  learnMoreHref: 'https://www.questionpro.com/help/',
};

export const SURVEY_DOWNLOAD_RETIRING_NOTICE = {
  title: 'Deprecating after 12/31/2026',
  body: 'These download options will not be available after 12/31/2026. Existing surveys will not be impacted with this change.',
};

export const SURVEY_DESIGN_PANEL_TABS: { id: SurveyDesignPanelTabId; label: string }[] = [
  { id: 'themes', label: 'Themes' },
  { id: 'customize', label: 'Customize' },
  { id: 'settings', label: 'Settings' },
];

export const SURVEY_DESIGN_THEMES: SurveyDesignTheme[] = [
  {
    id: 'theme-opinium',
    label: 'Opinium',
    backgroundColor: '#f6f6f6',
    accentColor: '#fc6ac8',
    headerColor: '#093a4e',
    buttonColor: '#5b645f',
    optionAccentColor: '#fc6ac8',
  },
  { id: 'theme-01', label: 'Ocean Blue', backgroundColor: '#ffffff', accentColor: '#1b87e6', headerColor: '#1b87e6', buttonColor: '#1b87e6', optionAccentColor: '#1b87e6' },
  { id: 'theme-02', label: 'Midnight', backgroundColor: '#0f172a', accentColor: '#38bdf8', headerColor: '#0f172a', buttonColor: '#0284c7', optionAccentColor: '#38bdf8' },
  { id: 'theme-03', label: 'Forest', backgroundColor: '#f8fafc', accentColor: '#059669', headerColor: '#047857', buttonColor: '#059669', optionAccentColor: '#10b981' },
  { id: 'theme-04', label: 'Sunset', backgroundColor: '#fff7ed', accentColor: '#ea580c', headerColor: '#c2410c', buttonColor: '#ea580c', optionAccentColor: '#f97316' },
  { id: 'theme-05', label: 'Lavender', backgroundColor: '#faf5ff', accentColor: '#7c3aed', headerColor: '#6d28d9', buttonColor: '#7c3aed', optionAccentColor: '#8b5cf6' },
  { id: 'theme-06', label: 'Slate', backgroundColor: '#f1f5f9', accentColor: '#475569', headerColor: '#334155', buttonColor: '#475569', optionAccentColor: '#64748b' },
  { id: 'theme-07', label: 'Rose', backgroundColor: '#fff1f2', accentColor: '#e11d48', headerColor: '#be123c', buttonColor: '#e11d48', optionAccentColor: '#f43f5e' },
  { id: 'theme-08', label: 'Teal', backgroundColor: '#f0fdfa', accentColor: '#0d9488', headerColor: '#0f766e', buttonColor: '#0d9488', optionAccentColor: '#14b8a6' },
  { id: 'theme-09', label: 'Amber', backgroundColor: '#fffbeb', accentColor: '#d97706', headerColor: '#b45309', buttonColor: '#d97706', optionAccentColor: '#f59e0b' },
  { id: 'theme-10', label: 'Indigo', backgroundColor: '#eef2ff', accentColor: '#4f46e5', headerColor: '#4338ca', buttonColor: '#4f46e5', optionAccentColor: '#6366f1' },
  { id: 'theme-11', label: 'Charcoal', backgroundColor: '#111827', accentColor: '#fbbf24', headerColor: '#111827', buttonColor: '#f59e0b', optionAccentColor: '#fbbf24' },
  { id: 'theme-12', label: 'Sky', backgroundColor: '#f0f9ff', accentColor: '#0284c7', headerColor: '#0369a1', buttonColor: '#0284c7', optionAccentColor: '#0ea5e9' },
  { id: 'theme-13', label: 'Mint', backgroundColor: '#ecfdf5', accentColor: '#16a34a', headerColor: '#15803d', buttonColor: '#16a34a', optionAccentColor: '#22c55e' },
  { id: 'theme-14', label: 'Coral', backgroundColor: '#fff5f5', accentColor: '#f97316', headerColor: '#ea580c', buttonColor: '#f97316', optionAccentColor: '#fb923c' },
  { id: 'theme-15', label: 'Plum', backgroundColor: '#fdf4ff', accentColor: '#a21caf', headerColor: '#86198f', buttonColor: '#a21caf', optionAccentColor: '#c026d3' },
  { id: 'theme-16', label: 'Neutral', backgroundColor: '#ffffff', accentColor: '#374151', headerColor: '#111827', buttonColor: '#374151', optionAccentColor: '#4b5563' },
];

export const SURVEY_DESIGN_BACKGROUND_STYLE_OPTIONS = [
  { value: 'solid', label: 'Solid' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'pattern', label: 'Pattern' },
] as const;

export const SURVEY_DESIGN_FONT_FAMILY_OPTIONS = [
  { value: 'fira-sans', label: 'Fira Sans' },
  { value: 'inter', label: 'Inter' },
  { value: 'roboto', label: 'Roboto' },
  { value: 'georgia', label: 'Georgia' },
] as const;

const DEFAULT_TYPOGRAPHY = {
  title: { color: '#1b87e6', weight: 'regular' as const, sizePx: 32 },
  question: { color: '#4b5563', weight: 'regular' as const, sizePx: 22 },
  answer: { color: '#4b5563', weight: 'regular' as const, sizePx: 16 },
  buttonText: { color: '#ffffff', weight: 'regular' as const, sizePx: 20 },
  validationMessage: { color: '#ef4444', weight: 'regular' as const, sizePx: 16 },
};

export const DEFAULT_SURVEY_DESIGN_CUSTOMIZE: SurveyDesignCustomizeSettings = {
  backgroundStyle: 'solid',
  showProgressBar: true,
  presetId: 'survey-customized',
  customCssEnabled: false,
  customCss: '',
  themeColor: '#1b87e6',
  logoBackground: '#ffffff',
  titleBackground: '#ffffff',
  surveyBackground: '#ffffff',
  contentArea: '#ffffff',
  answerHover: '#e8f4fc',
  submitButton: '#1b87e6',
  progressBar: '#1b87e6',
  fontFamily: 'fira-sans',
  ...DEFAULT_TYPOGRAPHY,
};

/** Defaults applied when switching to the Retro layout. */
export const RETRO_LAYOUT_DEFAULTS: Pick<
  SurveyDesignSettings,
  'selectedThemeId' | 'customize' | 'behavior'
> = {
  selectedThemeId: 'theme-opinium',
  customize: {
    ...DEFAULT_SURVEY_DESIGN_CUSTOMIZE,
    themeColor: '#093a4e',
    logoBackground: '#ffffff',
    titleBackground: '#ffffff',
    surveyBackground: '#f6f6f6',
    contentArea: '#ffffff',
    answerHover: '#ededed',
    submitButton: '#5b645f',
    progressBar: '#fc6ac8',
    fontFamily: 'inter',
    title: { color: '#000000', weight: 'regular', sizePx: 18 },
    question: { color: '#000000', weight: 'regular', sizePx: 18 },
    answer: { color: '#000000', weight: 'regular', sizePx: 16 },
    buttonText: { color: '#ffffff', weight: 'regular', sizePx: 16 },
    validationMessage: { color: '#ef4444', weight: 'regular', sizePx: 14 },
    showProgressBar: true,
  },
  behavior: {
    showQuestionNumbers: false,
    showRequiredIndicator: false,
    allowBackNavigation: true,
  },
};

export const DEFAULT_SURVEY_DESIGN_BEHAVIOR: SurveyDesignBehaviorSettings = {
  showQuestionNumbers: false,
  showRequiredIndicator: true,
  allowBackNavigation: true,
};

export const DEFAULT_SURVEY_DESIGN_SETTINGS: SurveyDesignSettings = {
  layout: 'focus',
  panelTab: 'themes',
  selectedThemeId: SURVEY_DESIGN_THEMES[0].id,
  customize: DEFAULT_SURVEY_DESIGN_CUSTOMIZE,
  behavior: DEFAULT_SURVEY_DESIGN_BEHAVIOR,
};

export function surveyDesignSettingsStorageKey(surveyId: number): string {
  return `survey-design-settings-v1-${surveyId}`;
}

/** Layout saved from Design. `null` when this survey has no saved settings yet. */
export function readStoredSurveyLayout(surveyId: number): SurveyLayoutId | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`survey-re:${surveyDesignSettingsStorageKey(surveyId)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { layout?: SurveyLayoutId };
    return parsed.layout ?? null;
  } catch {
    return null;
  }
}

export function getSurveyDesignTheme(themeId: string): SurveyDesignTheme {
  return (
    SURVEY_DESIGN_THEMES.find((theme) => theme.id === themeId) ?? SURVEY_DESIGN_THEMES[0]
  );
}

function parseHexColor(hex: string): { r: number; g: number; b: number } | null {
  const normalized = hex.trim().replace('#', '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => `${char}${char}`)
          .join('')
      : normalized;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  };
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function getRelativeLuminance(hex: string): number {
  const rgb = parseHexColor(hex);
  if (!rgb) return 1;
  return (
    0.2126 * channelLuminance(rgb.r) +
    0.7152 * channelLuminance(rgb.g) +
    0.0722 * channelLuminance(rgb.b)
  );
}

export function getContrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(getRelativeLuminance(foreground), getRelativeLuminance(background));
  const darker = Math.min(getRelativeLuminance(foreground), getRelativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickContrastingColor(
  background: string,
  light = '#ffffff',
  dark = '#111827'
): string {
  return getContrastRatio(light, background) >= getContrastRatio(dark, background) ? light : dark;
}

export interface SurveyDesignThemeContrast {
  isDarkBackground: boolean;
  pageText: string;
  mutedText: string;
  optionRowBg: string;
  optionText: string;
  buttonText: string;
  checkMark: string;
  progressTrack: string;
  progressLabel: string;
}

/** Contrast-safe surface/text colors derived from a theme. */
export function getSurveyDesignThemeContrast(theme: SurveyDesignTheme): SurveyDesignThemeContrast {
  const isDarkBackground = getRelativeLuminance(theme.backgroundColor) < 0.45;
  const pageText = pickContrastingColor(theme.backgroundColor);
  const mutedText = isDarkBackground ? '#cbd5e1' : '#64748b';
  const optionRowBg = isDarkBackground ? '#f6f6f6' : theme.backgroundColor === '#ffffff' ? '#f6f6f6' : theme.backgroundColor;
  const optionText = pickContrastingColor(optionRowBg, '#ffffff', '#000000');
  const buttonText = pickContrastingColor(theme.buttonColor);
  const selectedFill = theme.headerColor;
  const preferredCheck = theme.optionAccentColor;
  const checkMark =
    getContrastRatio(preferredCheck, selectedFill) >= 3
      ? preferredCheck
      : pickContrastingColor(selectedFill);
  const progressTrack = isDarkBackground
    ? pickContrastingColor(theme.backgroundColor, '#94a3b8', '#5b645f')
    : theme.buttonColor;
  const progressLabel = pickContrastingColor(
    isDarkBackground ? theme.backgroundColor : '#ffffff',
    '#e2e8f0',
    '#4c534f'
  );

  return {
    isDarkBackground,
    pageText,
    mutedText,
    optionRowBg,
    optionText,
    buttonText,
    checkMark,
    progressTrack,
    progressLabel,
  };
}

function normalizeTypographyStyle(
  value: Partial<SurveyDesignTypographyStyle> | undefined,
  fallback: SurveyDesignTypographyStyle
): SurveyDesignTypographyStyle {
  const weight = value?.weight;
  return {
    color: value?.color || fallback.color,
    weight:
      weight === 'medium' || weight === 'semibold' || weight === 'bold' || weight === 'regular'
        ? weight
        : fallback.weight,
    sizePx:
      typeof value?.sizePx === 'number' && Number.isFinite(value.sizePx)
        ? Math.max(8, Math.min(96, Math.round(value.sizePx)))
        : fallback.sizePx,
  };
}

export function normalizeSurveyDesignSettings(
  partial: Partial<SurveyDesignSettings> | null | undefined
): SurveyDesignSettings {
  const customizePartial: Partial<SurveyDesignCustomizeSettings> = partial?.customize ?? {};
  const merged = {
    ...DEFAULT_SURVEY_DESIGN_SETTINGS,
    ...partial,
    customize: {
      ...DEFAULT_SURVEY_DESIGN_CUSTOMIZE,
      ...customizePartial,
      title: normalizeTypographyStyle(customizePartial.title, DEFAULT_SURVEY_DESIGN_CUSTOMIZE.title),
      question: normalizeTypographyStyle(
        customizePartial.question,
        DEFAULT_SURVEY_DESIGN_CUSTOMIZE.question
      ),
      answer: normalizeTypographyStyle(
        customizePartial.answer,
        DEFAULT_SURVEY_DESIGN_CUSTOMIZE.answer
      ),
      buttonText: normalizeTypographyStyle(
        customizePartial.buttonText,
        DEFAULT_SURVEY_DESIGN_CUSTOMIZE.buttonText
      ),
      validationMessage: normalizeTypographyStyle(
        customizePartial.validationMessage,
        DEFAULT_SURVEY_DESIGN_CUSTOMIZE.validationMessage
      ),
    },
    behavior: {
      ...DEFAULT_SURVEY_DESIGN_BEHAVIOR,
      ...partial?.behavior,
    },
  };

  if (!SURVEY_DESIGN_THEMES.some((theme) => theme.id === merged.selectedThemeId)) {
    merged.selectedThemeId = SURVEY_DESIGN_THEMES[0].id;
  }

  if (!SURVEY_LAYOUT_OPTIONS.some((layout) => layout.id === merged.layout)) {
    merged.layout = 'focus';
  }

  if (
    merged.customize.presetId !== 'survey-customized' &&
    merged.customize.presetId !== 'default' &&
    merged.customize.presetId !== 'brand'
  ) {
    merged.customize.presetId = 'survey-customized';
  }

  return merged;
}

export function getSurveyDesignFontFamily(value: SurveyDesignFontFamily): string {
  switch (value) {
    case 'inter':
      return 'Inter, "Segoe UI", Roboto, Arial, sans-serif';
    case 'roboto':
      return 'Roboto, Arial, sans-serif';
    case 'georgia':
      return 'Georgia, "Times New Roman", serif';
    case 'fira-sans':
    default:
      return '"Fira Sans", Arial, sans-serif';
  }
}

export function getSurveyDesignFontWeight(value: SurveyDesignFontWeight): number {
  switch (value) {
    case 'medium':
      return 500;
    case 'semibold':
      return 600;
    case 'bold':
      return 700;
    case 'regular':
    default:
      return 400;
  }
}
