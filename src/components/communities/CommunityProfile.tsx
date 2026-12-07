'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { format, isSameDay, isToday } from 'date-fns';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { useWickUILib, type WickUILib } from '@/components/ui/useWickUILib';
import {
  MOCK_DEFAULT_SURVEYS,
  MOCK_PROFILE_FIELDS,
  MOCK_PROFILE_GROUPS,
  MOCK_PROFILING_SURVEYS,
  PROFILE_FIELD_TYPE_GROUPS,
  cloneCommunityProfileFields,
  communityProfileFieldsStorageKey,
  type CommunityProfileField,
  type DefaultSurvey,
  type ProfileFieldType,
  type ProfileGroup,
  type ProfilingSurvey,
} from '@/data/mock-community-profile';
import { usePersistedState } from '@/hooks/usePersistedState';
import styles from './CommunityProfile.module.css';

const WuTooltip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((module) => ({ default: module.WuTooltip })),
  { ssr: false },
);
const WuToggle = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((module) => ({ default: module.WuToggle })),
  { ssr: false },
);
const WuMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((module) => ({ default: module.WuMenu })),
  { ssr: false },
);
const WuMenuItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((module) => ({ default: module.WuMenuItem })),
  { ssr: false },
);

const NAV = [
  { id: 'fields', label: 'Community member profile' },
  { id: 'groups', label: 'Profile groups' },
  { id: 'profiling', label: 'Profiling surveys' },
  { id: 'defaults', label: 'Default surveys' },
] as const;

type ProfileView = (typeof NAV)[number]['id'];

interface FieldDraft {
  id: string | null;
  language: string;
  label: string;
  title: string;
  type: ProfileFieldType | '';
  groupId: string;
  forceValidation: boolean;
  privateField: boolean;
  conditionalLogic: boolean;
  conditionFieldId: string;
  customVariable: string;
  dataShareVisual: string;
  choicesText: string;
  ageRanges: boolean;
  ageRangeLabel: string;
  ageRangeEnds: number[];
  sourceFieldId: string;
}

interface AgeRange {
  from: number;
  to: number;
}

const DEFAULT_AGE_ENDS = [18];
const SATURDAY_SYNC_HOUR = 2;

const PROFILE_LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Portuguese', 'Hindi', 'Japanese'];
const CUSTOM_VARIABLES = ['None', 'Custom 1', 'Custom 2', 'Custom 3', 'Custom 4', 'Custom 5'];
const DATASHARE_VISUALS = ['Disabled', 'Text', 'Chart'];
const FIELD_TEXT_LIMIT = 100;
const FIELD_TYPE_ALIASES: Record<string, string> = {
  'Single Select': 'Single select',
  'Multi Select': 'Multi select',
  'Large Text / Description': 'Large Text/ Description',
};

function canonicalFieldType(type: string): string {
  return FIELD_TYPE_ALIASES[type] ?? type;
}

function isChoiceFieldType(type: string): boolean {
  const canonical = canonicalFieldType(type);
  return canonical === 'Single select' || canonical === 'Multi select';
}

function isBirthdayFieldType(type: string): boolean {
  return canonicalFieldType(type) === 'Date/ Birthday';
}

function ageRangesFromEnds(ends: number[]): AgeRange[] {
  const ranges: AgeRange[] = [];
  let from = 0;
  ends.forEach((end) => {
    ranges.push({ from, to: end });
    from = end + 1;
  });
  return ranges;
}

function ageChoiceLabels(ends: number[]): string[] {
  return ageRangesFromEnds(ends).map((range) => `${range.from} to ${range.to}`);
}

function endsFromChoices(choices: string[]): number[] | null {
  const ends = choices.flatMap((choice) => {
    const match = /^(\d+)\s+to\s+(\d+)$/.exec(choice.trim());
    return match ? [Number(match[2])] : [];
  });
  return ends.length > 0 ? ends : null;
}

function shiftAgeEnds(ends: number[], index: number, nextEnd: number): number[] {
  const from = index === 0 ? 0 : ends[index - 1] + 1;
  const clamped = Math.min(120, Math.max(from, Math.round(nextEnd)));
  if (!Number.isFinite(clamped)) return ends;
  const delta = clamped - ends[index];
  const shifted = ends.map((end, i) => (i < index ? end : end + delta));
  for (let i = 0; i < shifted.length; i += 1) {
    const min = i === 0 ? 0 : shifted[i - 1] + 1;
    shifted[i] = Math.min(120, Math.max(min, shifted[i]));
  }
  return shifted;
}

function addAgeBand(ends: number[]): number[] {
  if (ends.length === 0) return [18];
  const previous = ends.length === 1 ? 0 : ends[ends.length - 2];
  const step = Math.max(1, ends[ends.length - 1] - previous);
  const next = ends[ends.length - 1] + step;
  if (next > 120) return ends;
  return [...ends, next];
}

function lastSaturdaySync(now = new Date()): Date {
  const scheduled = new Date(now);
  const daysSinceSaturday = (scheduled.getDay() + 1) % 7;
  scheduled.setDate(scheduled.getDate() - daysSinceSaturday);
  scheduled.setHours(SATURDAY_SYNC_HOUR, 0, 0, 0);
  if (scheduled.getTime() > now.getTime()) scheduled.setDate(scheduled.getDate() - 7);
  return scheduled;
}

function nextSaturdaySync(now = new Date()): Date {
  const next = new Date(lastSaturdaySync(now));
  next.setDate(next.getDate() + 7);
  return next;
}

function formatTimeWithZone(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'long',
  }).format(date);
}

function formatSyncWhen(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'an unknown time';
  const time = formatTimeWithZone(date);
  if (isToday(date)) return `today at ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return `yesterday at ${time}`;
  return `${format(date, 'MMM d, yyyy')} at ${time}`;
}

function formatNextSync(now = new Date()): string {
  const next = nextSaturdaySync(now);
  return `${format(next, 'EEE, MMM d, yyyy')} at ${formatTimeWithZone(next)}`;
}

function sameEnds(left: number[] | undefined, right: number[] | undefined): boolean {
  return (left ?? []).join(',') === (right ?? []).join(',');
}

function effectiveSync(field: CommunityProfileField): { at: string; ends: number[] } | null {
  if (!field.linkedFieldId || !field.ageRangeEnds?.length) return null;
  return {
    at: field.ageRangeSyncedAt ?? lastSaturdaySync().toISOString(),
    ends: field.ageRangeSyncedEnds?.length ? [...field.ageRangeSyncedEnds] : [...field.ageRangeEnds],
  };
}

const MENU_ITEM_CLASS =
  'flex w-full items-center justify-start gap-2 rounded-[2px] px-3 py-2 text-left text-[13px] font-normal text-[#3c4654] hover:bg-[#f4f6f8]';

function emptyDraft(): FieldDraft {
  return {
    id: null,
    language: 'English',
    label: '',
    title: '',
    type: '',
    groupId: '',
    forceValidation: false,
    privateField: false,
    conditionalLogic: false,
    conditionFieldId: '',
    customVariable: 'None',
    dataShareVisual: 'Disabled',
    choicesText: '',
    ageRanges: false,
    ageRangeLabel: 'Age range',
    ageRangeEnds: [...DEFAULT_AGE_ENDS],
    sourceFieldId: '',
  };
}

function draftFromField(field: CommunityProfileField): FieldDraft {
  return {
    id: field.id,
    language: field.language ?? 'English',
    label: field.label,
    title: field.title ?? field.label,
    type: field.type,
    groupId: field.groupId ?? '',
    forceValidation: field.required,
    privateField: field.privateField ?? false,
    conditionalLogic: field.conditionalLogic ?? false,
    conditionFieldId: field.conditionFieldId ?? '',
    customVariable: field.customVariable ?? 'None',
    dataShareVisual: field.dataShareVisual ?? 'Disabled',
    choicesText: field.choices.join('\n'),
    ageRanges: Boolean(field.ageRangeEnds?.length),
    ageRangeLabel: 'Age range',
    ageRangeEnds: field.ageRangeEnds?.length ? [...field.ageRangeEnds] : [...DEFAULT_AGE_ENDS],
    sourceFieldId: field.sourceFieldId ?? '',
  };
}

function choicesFromText(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function nextId(prefix: string, ids: string[]): string {
  const max = ids.reduce((highest, id) => {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(id);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `${prefix}-${max + 1}`;
}

const DEFAULT_PROFILE_FIELDS = cloneCommunityProfileFields(MOCK_PROFILE_FIELDS);

export function CommunityProfile({
  communityId,
  communityName,
}: {
  communityId: string | number;
  communityName: string;
}) {
  const { showToast } = useWuShowToast();
  const wick = useWickUILib();
  const [view, setView] = useState<ProfileView>('fields');
  const [showInPortal, setShowInPortal] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fields, setFields] = usePersistedState<CommunityProfileField[]>(
    communityProfileFieldsStorageKey(communityId),
    DEFAULT_PROFILE_FIELDS,
  );
  const [groups, setGroups] = useState<ProfileGroup[]>(() =>
    MOCK_PROFILE_GROUPS.map((group) => ({ ...group })),
  );
  const [profiling, setProfiling] = useState<ProfilingSurvey[]>(() =>
    MOCK_PROFILING_SURVEYS.map((survey) => ({ ...survey })),
  );
  const [defaults, setDefaults] = useState<DefaultSurvey[]>(() =>
    MOCK_DEFAULT_SURVEYS.map((survey) => ({ ...survey })),
  );
  const [draft, setDraft] = useState<FieldDraft | null>(null);
  const [ageTarget, setAgeTarget] = useState<{ sourceId: string; label: string; ends: number[] } | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [groupDraft, setGroupDraft] = useState<ProfileGroup | null>(null);
  const [surveyDraft, setSurveyDraft] = useState<'profiling' | 'default' | null>(null);
  const [surveyName, setSurveyName] = useState('');
  const [confirm, setConfirm] = useState<{ type: 'field' | 'group'; id: string } | null>(null);

  const groupName = useMemo(() => {
    const names = new Map(groups.map((group) => [group.id, group.name]));
    return (groupId: string | null) => (groupId ? names.get(groupId) ?? 'N/A' : 'N/A');
  }, [groups]);

  function exportFields(): void {
    if (fields.length === 0) {
      showToast({ message: 'Nothing to export', variant: 'error' });
      return;
    }
    const header = ['#', 'Label', 'Required', 'Profile group', 'Type'];
    const lines = fields.map((field, index) => [
      String(index + 1),
      field.label,
      field.required ? 'Yes' : 'No',
      groupName(field.groupId),
      field.type,
    ]);
    const csv = [header, ...lines].map((columns) => columns.map(escapeCsv).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${communityName.replace(/\s+/g, '-').toLowerCase()}-profile-fields.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast({ message: `Exported ${fields.length} profile fields`, variant: 'success' });
  }

  async function copyLabels(): Promise<void> {
    const text = fields.map((field) => field.label).join('\n');
    if (!text) {
      showToast({ message: 'No profile fields to copy', variant: 'info' });
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast({ message: 'Profile field labels copied', variant: 'success' });
    } catch {
      showToast({ message: 'Unable to copy profile field labels', variant: 'error' });
    }
  }

  function openAgeRanges(field: CommunityProfileField): void {
    const birthday = field.sourceFieldId
      ? fields.find((item) => item.id === field.sourceFieldId)
      : field;
    if (!birthday || !isBirthdayFieldType(birthday.type)) return;
    const linked = fields.find((item) => item.id === birthday.linkedFieldId);
    setAgeTarget({
      sourceId: birthday.id,
      label: linked?.label ?? 'Age range',
      ends: birthday.ageRangeEnds?.length
        ? [...birthday.ageRangeEnds]
        : endsFromChoices(linked?.choices ?? []) ?? [...DEFAULT_AGE_ENDS],
    });
  }

  function openField(field: CommunityProfileField): void {
    if (field.sourceFieldId) {
      openAgeRanges(field);
      return;
    }
    setDraft(draftFromField(field));
  }

  function saveAgeRanges(): void {
    if (!ageTarget) return;
    const label = ageTarget.label.trim();
    if (!label) {
      showToast({ message: 'Enter a label for the age range', variant: 'error' });
      return;
    }
    if (ageTarget.ends.length < 1) {
      showToast({ message: 'Add at least one age range', variant: 'error' });
      return;
    }
    const birthday = fields.find((field) => field.id === ageTarget.sourceId);
    if (!birthday) return;
    const ageId = birthday.linkedFieldId ?? nextId('field', fields.map((field) => field.id));
    const existingAge = fields.find((field) => field.id === ageId);
    const alreadySynced = Boolean(birthday.ageRangeSyncedAt);
    const age: CommunityProfileField = {
      id: ageId,
      label,
      title: existingAge && existingAge.label === label ? existingAge.title ?? label : label,
      required: false,
      groupId: birthday.groupId,
      type: 'Single select',
      choices: ageChoiceLabels(ageTarget.ends),
      language: birthday.language,
      privateField: true,
      sourceFieldId: birthday.id,
      customVariable: 'None',
      dataShareVisual: 'Disabled',
    };
    setFields((current) => {
      const withBirthday = current.map((field) =>
        field.id === birthday.id
          ? {
              ...field,
              linkedFieldId: ageId,
              ageRangeEnds: [...ageTarget.ends],
              ageRangeSyncedAt: alreadySynced ? field.ageRangeSyncedAt : lastSaturdaySync().toISOString(),
              ageRangeSyncedEnds:
                alreadySynced && field.ageRangeSyncedEnds?.length
                  ? field.ageRangeSyncedEnds
                  : [...ageTarget.ends],
            }
          : field,
      );
      const rest = withBirthday.filter((field) => field.id !== ageId);
      const at = rest.findIndex((field) => field.id === birthday.id);
      rest.splice(at + 1, 0, age);
      return rest;
    });
    setAgeTarget(null);
    showToast({
      message: existingAge ? `Updated hidden age range “${label}”` : `Added hidden age range “${label}”`,
      variant: 'success',
    });
  }

  function syncDerivedRanges(sourceId: string): void {
    const birthday = fields.find((field) => field.id === sourceId);
    if (!birthday?.linkedFieldId || !birthday.ageRangeEnds?.length) {
      showToast({ message: 'Save the derived profile field before syncing', variant: 'info' });
      return;
    }
    if (ageTarget?.sourceId === sourceId && !sameEnds(birthday.ageRangeEnds, ageTarget.ends)) {
      showToast({ message: 'Save the range changes before syncing', variant: 'info' });
      return;
    }
    if (syncingId) return;
    setSyncingId(sourceId);
    window.setTimeout(() => {
      const syncedAt = new Date().toISOString();
      setFields((current) =>
        current.map((field) =>
          field.id === sourceId
            ? {
                ...field,
                ageRangeSyncedAt: syncedAt,
                ageRangeSyncedEnds: field.ageRangeEnds ? [...field.ageRangeEnds] : undefined,
              }
            : field,
        ),
      );
      setSyncingId(null);
      showToast({ message: 'Derived profile field synced', variant: 'success' });
    }, 700);
  }

  function saveField(): void {
    if (!draft) return;
    const label = draft.label.trim();
    const title = draft.title.trim();
    if (!label) {
      showToast({ message: 'Enter a label', variant: 'error' });
      return;
    }
    if (!title) {
      showToast({ message: 'Enter a title', variant: 'error' });
      return;
    }
    if (draft.sourceFieldId) {
      if (draft.ageRangeEnds.length < 1) {
        showToast({ message: 'Add at least one age range', variant: 'error' });
        return;
      }
      const ageId = draft.id ?? nextId('field', fields.map((field) => field.id));
      const age: CommunityProfileField = {
        id: ageId,
        label,
        title,
        required: false,
        groupId: draft.groupId || null,
        type: 'Single select',
        choices: ageChoiceLabels(draft.ageRangeEnds),
        language: draft.language,
        privateField: true,
        sourceFieldId: draft.sourceFieldId,
        customVariable: draft.customVariable,
        dataShareVisual: draft.dataShareVisual,
      };
      setFields((current) =>
        current.map((field) => {
          if (field.id === ageId) return age;
          if (field.id === draft.sourceFieldId) {
            return { ...field, linkedFieldId: ageId, ageRangeEnds: [...draft.ageRangeEnds] };
          }
          return field;
        }),
      );
      setDraft(null);
      showToast({ message: `Updated hidden age range “${label}”`, variant: 'success' });
      return;
    }
    if (!draft.type) {
      showToast({ message: 'Select a field type', variant: 'error' });
      return;
    }
    const birthday = isBirthdayFieldType(draft.type);
    const selects = isChoiceFieldType(draft.type);
    const choices = selects ? choicesFromText(draft.choicesText) : [];
    if (selects && choices.length < 2) {
      showToast({ message: 'Add at least two choices', variant: 'error' });
      return;
    }
    const birthdayId = draft.id ?? nextId('field', fields.map((field) => field.id));
    const previous = fields.find((field) => field.id === birthdayId);
    const previousLinkedId = previous?.linkedFieldId;
    const next: CommunityProfileField = {
      id: birthdayId,
      label,
      title,
      required: draft.forceValidation,
      groupId: draft.groupId || null,
      type: draft.type,
      choices,
      language: draft.language,
      privateField: draft.privateField,
      conditionalLogic: draft.conditionalLogic,
      conditionFieldId: draft.conditionalLogic ? draft.conditionFieldId : '',
      customVariable: draft.customVariable,
      dataShareVisual: draft.dataShareVisual,
    };
    if (birthday && previous?.linkedFieldId) {
      next.linkedFieldId = previous.linkedFieldId;
      next.ageRangeEnds = previous.ageRangeEnds;
      next.ageRangeSyncedAt = previous.ageRangeSyncedAt;
      next.ageRangeSyncedEnds = previous.ageRangeSyncedEnds;
    }
    const dropLinkedId = !birthday ? previousLinkedId : undefined;
    setFields((current) => {
      const withoutLinked = dropLinkedId
        ? current.filter((field) => field.id !== dropLinkedId)
        : current;
      return draft.id
        ? withoutLinked.map((field) => (field.id === birthdayId ? next : field))
        : [...withoutLinked, next];
    });
    setDraft(null);
    showToast({
      message: dropLinkedId
        ? `Updated “${label}” and removed the hidden age range`
        : draft.id
          ? `Updated “${label}”`
          : `Added “${label}”`,
      variant: 'success',
    });
  }

  function saveGroup(): void {
    if (!groupDraft) return;
    const name = groupDraft.name.trim();
    if (!name) {
      showToast({ message: 'Enter a group name', variant: 'error' });
      return;
    }
    const id = groupDraft.id || nextId('group', groups.map((group) => group.id));
    const next = { ...groupDraft, id, name };
    setGroups((current) =>
      groupDraft.id
        ? current.map((group) => (group.id === groupDraft.id ? next : group))
        : [...current, next],
    );
    setGroupDraft(null);
    showToast({
      message: groupDraft.id ? `Updated “${name}”` : `Added “${name}”`,
      variant: 'success',
    });
  }

  function saveSurvey(): void {
    const name = surveyName.trim();
    if (!name) {
      showToast({ message: 'Enter a survey name', variant: 'error' });
      return;
    }
    if (surveyDraft === 'profiling') {
      setProfiling((current) => [
        ...current,
        {
          id: nextId('profiling', current.map((survey) => survey.id)),
          name,
          mappedQuestions: 0,
          status: 'Draft',
        },
      ]);
    } else {
      setDefaults((current) => [
        ...current,
        {
          id: nextId('default', current.map((survey) => survey.id)),
          name,
          audience: 'All members',
          status: 'Active',
        },
      ]);
    }
    setSurveyDraft(null);
    setSurveyName('');
    showToast({ message: `Added “${name}”`, variant: 'success' });
  }

  function confirmDelete(): void {
    if (!confirm) return;
    if (confirm.type === 'field') {
      const field = fields.find((item) => item.id === confirm.id);
      const linked = field?.linkedFieldId
        ? fields.find((item) => item.id === field.linkedFieldId)
        : undefined;
      setFields((current) =>
        current
          .filter((item) => item.id !== confirm.id && item.id !== field?.linkedFieldId)
          .map((item) =>
            item.id === field?.sourceFieldId
              ? {
                  ...item,
                  linkedFieldId: undefined,
                  ageRangeEnds: undefined,
                  ageRangeSyncedAt: undefined,
                  ageRangeSyncedEnds: undefined,
                }
              : item,
          ),
      );
      setDraft(null);
      showToast({
        message: linked
          ? `Deleted “${field?.label}” and hidden age range “${linked.label}”`
          : field
            ? `Deleted “${field.label}”`
            : 'Profile field deleted',
        variant: 'success',
      });
      return;
    }
    const group = groups.find((item) => item.id === confirm.id);
    setGroups((current) => current.filter((item) => item.id !== confirm.id));
    setFields((current) =>
      current.map((field) => (field.groupId === confirm.id ? { ...field, groupId: null } : field)),
    );
    setGroupDraft(null);
    showToast({ message: group ? `Deleted “${group.name}”` : 'Profile group deleted', variant: 'success' });
  }

  const confirmField = confirm?.type === 'field' ? fields.find((field) => field.id === confirm.id) : undefined;
  const confirmLinked = confirmField?.linkedFieldId
    ? fields.find((field) => field.id === confirmField.linkedFieldId)
    : undefined;
  const confirmName =
    confirm?.type === 'field'
      ? confirmField?.label
      : groups.find((group) => group.id === confirm?.id)?.name;
  const ageBirthday = ageTarget ? fields.find((field) => field.id === ageTarget.sourceId) : undefined;

  return (
    <div className={styles.shell}>
      <nav className={styles.sidebar} aria-label="Profile">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? styles.navOn : styles.navItem}
            aria-current={view === item.id ? 'page' : undefined}
            onClick={() => setView(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className={styles.main}>
        {view === 'fields' ? (
          <div className={styles.list}>
            <div className={styles.listHead}>
              <div className={styles.header}>
                <h2 className={styles.heading}>
                  Community member profile
                  <WuTooltip
                    content="Fields members complete in the community portal."
                    position="top"
                  >
                    <button type="button" className={styles.help} aria-label="About community member profile">
                      <span className="wm-help" aria-hidden />
                    </button>
                  </WuTooltip>
                </h2>
                <div className={styles.headerActions}>
                  <div className={styles.portalToggle}>
                    <span>My profile section in the portal</span>
                    <WuToggle
                      checked={showInPortal}
                      aria-label="My profile section in the portal"
                      onChange={(checked) => {
                        setShowInPortal(checked);
                        showToast({
                          message: checked
                            ? 'Profile section is visible in the portal'
                            : 'Profile section is hidden in the portal',
                          variant: 'success',
                        });
                      }}
                    />
                  </div>
                  <WuMenu
                    open={menuOpen}
                    onOpenChange={setMenuOpen}
                    align="end"
                    side="bottom"
                    sideOffset={4}
                    className="w-[210px] rounded-[2px] border border-[#e6e8eb] bg-white p-1 shadow-lg"
                    Trigger={
                      <button type="button" className={styles.kebab} aria-label="Profile actions">
                        <span className="wm-more-vert" aria-hidden />
                      </button>
                    }
                  >
                    <WuMenuItem
                      Icon={<span className="wm-download text-[18px] text-[#607080]" aria-hidden />}
                      className={MENU_ITEM_CLASS}
                      onClick={exportFields}
                    >
                      Export profile fields
                    </WuMenuItem>
                    <WuMenuItem
                      Icon={<span className="wm-content-copy text-[18px] text-[#607080]" aria-hidden />}
                      className={MENU_ITEM_CLASS}
                      onClick={() => void copyLabels()}
                    >
                      Copy field labels
                    </WuMenuItem>
                  </WuMenu>
                  <button
                    type="button"
                    className={styles.addButton}
                    onClick={() => setDraft(emptyDraft())}
                  >
                    <span className="wm-add" aria-hidden />
                    New profile field
                  </button>
                </div>
              </div>
            </div>
            {fields.length === 0 ? (
              <EmptyState
                icon="wm-badge"
                title="No profile fields yet"
                description="Add a field members can answer in the portal."
                action={
                  <button type="button" className={styles.addButton} onClick={() => setDraft(emptyDraft())}>
                    <span className="wm-add" aria-hidden />
                    New profile field
                  </button>
                }
              />
            ) : (
              <div className={styles.tableScroll}>
                <table className={`${styles.table} ${styles.fieldsTable} ${styles.sticky}`}>
                  <caption className={styles.caption}>Community member profile</caption>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Label</th>
                      <th>Profile group</th>
                      <th>Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fields
                      .filter((field) => !field.sourceFieldId)
                      .map((field, index) => {
                        const linked = field.linkedFieldId
                          ? fields.find((item) => item.id === field.linkedFieldId)
                          : undefined;
                        return (
                      <tr key={field.id} className={linked ? styles.linkedRow : undefined}>
                        <td className={styles.index}>{index + 1}</td>
                        <td className={styles.labelTd}>
                          <div className={styles.labelCell}>
                            {field.required ? (
                              <span className={styles.required} aria-hidden>
                                *
                              </span>
                            ) : null}
                            <div className={styles.labelStack}>
                              <button
                                type="button"
                                className={styles.labelLink}
                                onClick={() => openField(field)}
                              >
                                {field.label}
                              </button>
                              {isBirthdayFieldType(field.type) ? (
                                <div className={styles.linkedRange}>
                                  {linked ? (
                                    <WuTooltip content="Derived profile field" position="top">
                                      <button
                                        type="button"
                                        className={styles.rangeInfo}
                                        aria-label="Derived profile field"
                                        onClick={() => openAgeRanges(field)}
                                      >
                                        <span className="wm-info" aria-hidden />
                                      </button>
                                    </WuTooltip>
                                  ) : null}
                                  {linked ? (
                                    <button
                                      type="button"
                                      className={styles.labelLink}
                                      onClick={() => openAgeRanges(field)}
                                    >
                                      {linked.label}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className={styles.ageRowButton}
                                      aria-label="Add derived profile field"
                                      onClick={() => openAgeRanges(field)}
                                    >
                                      <span className={`wm-add ${styles.ageRowIcon}`} aria-hidden />
                                      <span className={styles.ageRowLabel}>Derived profile field</span>
                                    </button>
                                  )}
                                </div>
                              ) : null}
                              {isBirthdayFieldType(field.type) && field.linkedFieldId ? (
                                <RangeSyncLine
                                  field={field}
                                  syncing={syncingId === field.id}
                                  onSync={() => syncDerivedRanges(field.id)}
                                />
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className={field.groupId ? undefined : styles.muted}>
                          {groupName(field.groupId)}
                        </td>
                        <td>
                          <div className={styles.typeStack}>
                            <span>{field.type}</span>
                            {linked ? <span>{linked.type}</span> : null}
                          </div>
                        </td>
                      </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : null}

        {view === 'groups' ? (
          <section className={styles.panel} aria-label="Profile groups">
            <div className={styles.panelHead}>
              <h2 className={styles.heading}>Profile groups</h2>
              <button
                type="button"
                className={styles.addButton}
                onClick={() => setGroupDraft({ id: '', name: '', description: '' })}
              >
                <span className="wm-add" aria-hidden />
                New profile group
              </button>
            </div>
            <p className={styles.panelLead}>
              Group related profile fields. Fields without a group show as N/A.
            </p>
            <div className={styles.panelTable}>
              <table className={styles.table}>
                <caption className={styles.caption}>Profile groups</caption>
                <thead>
                  <tr>
                    <th>Group</th>
                    <th>Description</th>
                    <th>Fields</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((group) => {
                    const count = fields.filter((field) => field.groupId === group.id).length;
                    return (
                      <tr key={group.id}>
                        <td>
                          <button
                            type="button"
                            className={styles.labelLink}
                            onClick={() => setGroupDraft({ ...group })}
                          >
                            {group.name}
                          </button>
                        </td>
                        <td className={group.description ? undefined : styles.muted}>
                          {group.description || 'N/A'}
                        </td>
                        <td>{count}</td>
                        <td>
                          <button
                            type="button"
                            className={styles.dangerLink}
                            onClick={() => setConfirm({ type: 'group', id: group.id })}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {view === 'profiling' ? (
          <section className={styles.panel} aria-label="Profiling surveys">
            <div className={styles.panelHead}>
              <h2 className={styles.heading}>Profiling surveys</h2>
              <button
                type="button"
                className={styles.addButton}
                onClick={() => {
                  setSurveyName('');
                  setSurveyDraft('profiling');
                }}
              >
                <span className="wm-add" aria-hidden />
                New profiling survey
              </button>
            </div>
            <p className={styles.panelLead}>
              Surveys that fill profile fields when a member completes them.
            </p>
            <div className={styles.panelTable}>
              <table className={styles.table}>
                <caption className={styles.caption}>Profiling surveys</caption>
                <thead>
                  <tr>
                    <th>Survey</th>
                    <th>Questions mapped</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {profiling.map((survey) => (
                    <tr key={survey.id}>
                      <td>{survey.name}</td>
                      <td className={survey.mappedQuestions === null ? styles.muted : undefined}>
                        {survey.mappedQuestions === null ? 'N/A' : survey.mappedQuestions}
                      </td>
                      <td className={survey.status === 'Active' ? styles.active : styles.draft}>
                        {survey.status}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => showToast({ message: `Opened “${survey.name}”`, variant: 'success' })}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {view === 'defaults' ? (
          <section className={styles.panel} aria-label="Default surveys">
            <div className={styles.panelHead}>
              <h2 className={styles.heading}>Default surveys</h2>
              <button
                type="button"
                className={styles.addButton}
                onClick={() => {
                  setSurveyName('');
                  setSurveyDraft('default');
                }}
              >
                <span className="wm-add" aria-hidden />
                New default survey
              </button>
            </div>
            <p className={styles.panelLead}>Surveys offered to members from the community portal.</p>
            <div className={styles.panelTable}>
              <table className={styles.table}>
                <caption className={styles.caption}>Default surveys</caption>
                <thead>
                  <tr>
                    <th>Survey</th>
                    <th>Audience</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {defaults.map((survey) => (
                    <tr key={survey.id}>
                      <td>{survey.name}</td>
                      <td className={survey.audience ? undefined : styles.muted}>{survey.audience || 'N/A'}</td>
                      <td className={survey.status === 'Active' ? styles.active : styles.paused}>
                        {survey.status}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.linkBtn}
                          onClick={() => {
                            const next = survey.status === 'Active' ? 'Paused' : 'Active';
                            setDefaults((current) =>
                              current.map((item) =>
                                item.id === survey.id ? { ...item, status: next } : item,
                              ),
                            );
                            showToast({
                              message: next === 'Active' ? `Resumed “${survey.name}”` : `Paused “${survey.name}”`,
                              variant: 'success',
                            });
                          }}
                        >
                          {survey.status === 'Active' ? 'Pause' : 'Resume'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>

      {wick && draft ? (
        <FieldModal
          wick={wick}
          draft={draft}
          groups={groups}
          fields={fields}
          mergeTag={
            draft.id
              ? `{PROFILE_${Math.max(0, fields.findIndex((field) => field.id === draft.id))}}`
              : '{PROFILE_0}'
          }
          onChange={setDraft}
          onClose={() => setDraft(null)}
          onSave={saveField}
          onDelete={() => {
            if (draft.id) setConfirm({ type: 'field', id: draft.id });
          }}
        />
      ) : null}
      {wick && ageTarget ? (
        <AgeRangesModal
          wick={wick}
          sourceLabel={fields.find((field) => field.id === ageTarget.sourceId)?.label ?? 'this birthday'}
          label={ageTarget.label}
          ends={ageTarget.ends}
          canRemove={Boolean(ageBirthday?.linkedFieldId)}
          onLabelChange={(label) => setAgeTarget((current) => (current ? { ...current, label } : current))}
          onEndsChange={(ends) => setAgeTarget((current) => (current ? { ...current, ends } : current))}
          onClose={() => setAgeTarget(null)}
          onSave={saveAgeRanges}
          onRemove={() => {
            const birthday = fields.find((field) => field.id === ageTarget.sourceId);
            if (!birthday?.linkedFieldId) return;
            const linkedId = birthday.linkedFieldId;
            setFields((current) =>
              current
                .filter((field) => field.id !== linkedId)
                .map((field) =>
                  field.id === birthday.id
                    ? {
                        ...field,
                        linkedFieldId: undefined,
                        ageRangeEnds: undefined,
                        ageRangeSyncedAt: undefined,
                        ageRangeSyncedEnds: undefined,
                      }
                    : field,
                ),
            );
            setAgeTarget(null);
            showToast({ message: 'Removed the hidden age range', variant: 'success' });
          }}
        />
      ) : null}
      {wick && groupDraft ? (
        <GroupModal
          wick={wick}
          group={groupDraft}
          onChange={setGroupDraft}
          onClose={() => setGroupDraft(null)}
          onSave={saveGroup}
        />
      ) : null}
      {wick && surveyDraft ? (
        <SurveyNameModal
          wick={wick}
          title={surveyDraft === 'profiling' ? 'New profiling survey' : 'New default survey'}
          name={surveyName}
          onNameChange={setSurveyName}
          onClose={() => setSurveyDraft(null)}
          onSave={saveSurvey}
        />
      ) : null}
      <ConfirmModal
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title={confirm?.type === 'group' ? 'Delete profile group' : 'Delete profile field'}
        description={
          confirmLinked
            ? `Delete “${confirmName}” and the hidden age range “${confirmLinked.label}”?`
            : `Delete ${confirmName ? `“${confirmName}”` : 'this item'}?`
        }
        confirmLabel="Delete"
        variant="critical"
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function FieldModal({
  wick,
  draft,
  groups,
  fields,
  mergeTag,
  onChange,
  onClose,
  onSave,
  onDelete,
}: {
  wick: WickUILib;
  draft: FieldDraft;
  groups: ProfileGroup[];
  fields: CommunityProfileField[];
  mergeTag: string;
  onChange: (draft: FieldDraft) => void;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuButton } = wick;
  const { showToast } = useWuShowToast();
  const selects = isChoiceFieldType(draft.type);
  const linkedAge = Boolean(draft.sourceFieldId);
  const otherFields = fields.filter((field) => field.id !== draft.id);
  return (
    <WuModal
      open
      variant="action"
      size="md"
      maxWidth="46rem"
      className={styles.fieldDialog}
      onOpenChange={(open) => !open && onClose()}
    >
      <WuModalHeader className={styles.fieldHeader}>
        {draft.id ? 'Edit profile field' : 'New profile field'}
      </WuModalHeader>
      <WuModalContent className={styles.fieldBody}>
        <div className={styles.fieldForm}>
          <div className={styles.formRow}>
            <span className={styles.formLabel}>Languages</span>
            <LineSelect
              label="Languages"
              value={draft.language}
              onChange={(language) => onChange({ ...draft, language })}
            >
              {PROFILE_LANGUAGES.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </LineSelect>
          </div>
          <CountedField
            label="Label"
            required
            value={draft.label}
            onChange={(label) => onChange({ ...draft, label })}
          />
          <CountedField
            label="Title"
            required
            value={draft.title}
            onChange={(title) => onChange({ ...draft, title })}
          />
          <div className={styles.formRow}>
            <span className={styles.formLabel}>
              <span className={styles.req}>*</span> Field type
            </span>
            {linkedAge ? (
              <span className={styles.mergeTag}>Single select</span>
            ) : (
              <FieldTypeSelect
                value={draft.type}
                onChange={(type) => onChange({ ...draft, type: type as ProfileFieldType | '' })}
              />
            )}
          </div>
          {selects && !linkedAge ? (
            <div className={styles.formRow}>
              <span className={styles.formLabel}>Choices</span>
              <label className={styles.choiceField}>
                <textarea
                  className={styles.textarea}
                  value={draft.choicesText}
                  aria-label="Choices"
                  onChange={(event) => onChange({ ...draft, choicesText: event.target.value })}
                />
                <span className={styles.choiceNote}>One choice on each line.</span>
              </label>
            </div>
          ) : null}
          <div className={styles.formRow}>
            <span className={styles.formLabel}>Profile group</span>
            <LineSelect
              label="Profile group"
              value={draft.groupId}
              onChange={(groupId) => onChange({ ...draft, groupId })}
            >
              <option value="">Select</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </LineSelect>
          </div>
          <ToggleRow
            label="Force validation"
            checked={draft.forceValidation}
            onChange={(forceValidation) => onChange({ ...draft, forceValidation })}
          />
          <ToggleRow
            label="Private/Hidden field"
            checked={linkedAge || draft.privateField}
            onChange={(privateField) => {
              if (linkedAge) {
                showToast({
                  message: 'A linked age range stays hidden from members',
                  variant: 'info',
                });
                return;
              }
              onChange({ ...draft, privateField });
            }}
          />
          <ToggleRow
            label="Conditional logic"
            checked={draft.conditionalLogic}
            onChange={(conditionalLogic) => onChange({ ...draft, conditionalLogic })}
          />
          {draft.conditionalLogic ? (
            <div className={styles.formRow}>
              <span className={styles.formLabel}>Show when</span>
              <LineSelect
                label="Show when"
                value={draft.conditionFieldId}
                onChange={(conditionFieldId) => onChange({ ...draft, conditionFieldId })}
              >
                <option value="">Select a field</option>
                {otherFields.map((field) => (
                  <option key={field.id} value={field.id}>
                    {field.label}
                  </option>
                ))}
              </LineSelect>
            </div>
          ) : null}
          <div className={styles.formRow}>
            <span className={styles.formLabel}>Survey custom variable</span>
            <LineSelect
              label="Survey custom variable"
              value={draft.customVariable}
              onChange={(customVariable) => onChange({ ...draft, customVariable })}
            >
              {CUSTOM_VARIABLES.map((variable) => (
                <option key={variable} value={variable}>
                  {variable}
                </option>
              ))}
            </LineSelect>
          </div>
          <div className={styles.formRow}>
            <span className={styles.formLabel}>DataShare visual</span>
            <LineSelect
              label="DataShare visual"
              value={draft.dataShareVisual}
              onChange={(dataShareVisual) => onChange({ ...draft, dataShareVisual })}
            >
              {DATASHARE_VISUALS.map((visual) => (
                <option key={visual} value={visual}>
                  {visual}
                </option>
              ))}
            </LineSelect>
          </div>
          <div className={styles.formRow}>
            <span className={styles.formLabel}>Merge tag</span>
            <span className={styles.mergeTag}>{mergeTag}</span>
          </div>
        </div>
      </WuModalContent>
      <WuModalFooter className={styles.fieldFooter}>
        {draft.id ? (
          <WuButton variant="secondary" color="error" onClick={onDelete}>
            Delete
          </WuButton>
        ) : null}
        <button type="button" className={styles.outlineButton} onClick={onClose}>
          Cancel
        </button>
        <WuButton onClick={onSave}>Save</WuButton>
      </WuModalFooter>
    </WuModal>
  );
}

function CountedField({
  label,
  required,
  value,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={styles.formRow}>
      <span className={styles.formLabel}>
        {required ? <span className={styles.req}>*</span> : null}
        {label}
      </span>
      <label className={styles.counted}>
        <input
          value={value}
          maxLength={FIELD_TEXT_LIMIT}
          aria-label={label}
          onChange={(event) => onChange(event.target.value.slice(0, FIELD_TEXT_LIMIT))}
        />
        <span className={styles.counter}>
          {value.length}/{FIELD_TEXT_LIMIT}
        </span>
      </label>
    </div>
  );
}

function RangeSyncLine({
  field,
  syncing,
  onSync,
}: {
  field: CommunityProfileField;
  syncing: boolean;
  onSync: () => void;
}) {
  const sync = effectiveSync(field);
  if (!sync) return null;
  const stale = !sameEnds(sync.ends, field.ageRangeEnds);
  return (
    <div className={styles.syncRow}>
      <WuTooltip content={`Next sync ${formatNextSync()}.`} position="top">
        <span className={stale ? styles.syncStale : styles.fieldMeta}>
          Last synced {formatSyncWhen(sync.at)}
          {stale ? ' · ranges changed' : ''}
        </span>
      </WuTooltip>
      <button type="button" className={styles.syncNow} disabled={syncing} onClick={onSync}>
        <span className={`wm-sync ${syncing ? styles.syncSpin : ''}`} aria-hidden />
        <span>{syncing ? 'Syncing…' : 'Sync now'}</span>
      </button>
    </div>
  );
}

function AgeRangesModal({
  wick,
  sourceLabel,
  label,
  ends,
  canRemove,
  onLabelChange,
  onEndsChange,
  onClose,
  onSave,
  onRemove,
}: {
  wick: WickUILib;
  sourceLabel: string;
  label: string;
  ends: number[];
  canRemove: boolean;
  onLabelChange: (label: string) => void;
  onEndsChange: (ends: number[]) => void;
  onClose: () => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuButton } = wick;
  const ranges = ageRangesFromEnds(ends);
  const canAdd = addAgeBand(ends).length > ends.length;

  return (
    <WuModal
      open
      variant="action"
      size="md"
      maxWidth="40rem"
      className={styles.fieldDialog}
      onOpenChange={(open) => !open && onClose()}
    >
      <WuModalHeader className={styles.fieldHeader}>Derived profile field</WuModalHeader>
      <WuModalContent className={styles.fieldBody}>
        <div className={styles.ageModal}>
          <p className={styles.ageNote}>
            Hidden from members and filled from “{sourceLabel}”. Each range starts the year after the previous one
            and has its own end age.
          </p>
          <div className={styles.syncBar}>
            <div className={styles.syncCopy}>
              <span className={styles.syncTitle}>
                Syncs every Saturday at {formatTimeWithZone(lastSaturdaySync())}
              </span>
            </div>
          </div>
          <label className={styles.ageLabel}>
            Label
            <input
              value={label}
              maxLength={FIELD_TEXT_LIMIT}
              aria-label="Age range label"
              onChange={(event) => onLabelChange(event.target.value.slice(0, FIELD_TEXT_LIMIT))}
            />
          </label>
          <div className={styles.ageList}>
            {ranges.map((range, index) => {
              const choice = `${range.from} to ${range.to}`;
              return (
                <div key={`${range.from}-${index}`} className={styles.ageRow}>
                  <span className={styles.ageFrom}>{range.from}</span>
                  <span className={styles.ageWord}>to</span>
                  <AgeEndInput
                    from={range.from}
                    value={range.to}
                    onCommit={(nextEnd) => onEndsChange(shiftAgeEnds(ends, index, nextEnd))}
                  />
                  <span className={styles.ageChoice}>{choice}</span>
                  <button
                    type="button"
                    className={styles.ageRemove}
                    aria-label={`Remove ${choice}`}
                    disabled={ends.length <= 1}
                    onClick={() => onEndsChange(ends.filter((_, endIndex) => endIndex !== index))}
                  >
                    <span className="wm-close" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className={styles.ageAdd}
            disabled={!canAdd}
            onClick={() => onEndsChange(addAgeBand(ends))}
          >
            <span className="wm-add" aria-hidden />
            Add range
          </button>
          <p className={styles.ageHint}>
            Changing a range moves the ranges after it, so nothing overlaps or leaves a gap.
          </p>
        </div>
      </WuModalContent>
      <WuModalFooter className={styles.fieldFooter}>
        {canRemove ? (
          <WuButton variant="secondary" color="error" onClick={onRemove}>
            Remove
          </WuButton>
        ) : null}
        <button type="button" className={styles.outlineButton} onClick={onClose}>
          Cancel
        </button>
        <WuButton onClick={onSave}>Save</WuButton>
      </WuModalFooter>
    </WuModal>
  );
}

function AgeEndInput({
  from,
  value,
  onCommit,
}: {
  from: number;
  value: number;
  onCommit: (value: number) => void;
}) {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText(String(value));
  }, [value]);

  function commit(): void {
    if (!/^\d+$/.test(text)) {
      setText(String(value));
      return;
    }
    onCommit(Number(text));
  }

  return (
    <input
      className={styles.ageInput}
      inputMode="numeric"
      aria-label={`End of the range starting at ${from}`}
      value={text}
      onChange={(event) => setText(event.target.value.replace(/[^\d]/g, '').slice(0, 3))}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
        }
      }}
    />
  );
}

function FieldTypeSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selected = canonicalFieldType(value);

  useEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    const menu = menuRef.current;
    if (!root || !menu) return;
    const place = () => {
      const rect = root.getBoundingClientRect();
      const limit = window.innerHeight;
      menu.style.left = `${rect.left}px`;
      menu.style.top = `${rect.bottom + 1}px`;
      menu.style.width = `${rect.width}px`;
      menu.style.maxHeight = `${Math.max(160, Math.floor(limit - rect.bottom - 10))}px`;
    };
    place();
    const scroller = root.closest(`.${styles.fieldBody}`);
    const close = () => setOpen(false);
    scroller?.addEventListener('scroll', close);
    window.addEventListener('resize', place);
    return () => {
      scroller?.removeEventListener('scroll', close);
      window.removeEventListener('resize', place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function choose(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <div className={styles.selectWrap} ref={rootRef}>
      <button
        type="button"
        className={selected ? styles.lineSelect : `${styles.lineSelect} ${styles.placeholderSelect}`}
        aria-label="Field type"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {selected || 'Select'}
      </button>
      <span className={`wm-expand-more ${styles.selectIcon}`} aria-hidden />
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div ref={menuRef} className={styles.typeMenu} role="listbox" aria-label="Field type">
              <button
                type="button"
                role="option"
                aria-selected={!selected}
                className={!selected ? `${styles.typeChoice} ${styles.typeChoiceActive}` : styles.typeChoice}
                onClick={() => choose('')}
              >
                Select
              </button>
              {PROFILE_FIELD_TYPE_GROUPS.map((group) => (
                <div key={group.label} className={styles.typeGroup}>
                  <div className={styles.typeGroupLabel}>{group.label}</div>
                  {group.options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="option"
                      aria-selected={selected === option}
                      className={
                        selected === option ? `${styles.typeChoice} ${styles.typeChoiceActive}` : styles.typeChoice
                      }
                      onClick={() => choose(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function LineSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className={styles.selectWrap}>
      <select
        className={value ? styles.lineSelect : `${styles.lineSelect} ${styles.placeholderSelect}`}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
      <span className={`wm-expand-more ${styles.selectIcon}`} aria-hidden />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className={styles.formRow}>
      <span className={styles.formLabel}>{label}</span>
      <WuToggle checked={checked} aria-label={label} onChange={onChange} />
    </div>
  );
}

function GroupModal({
  wick,
  group,
  onChange,
  onClose,
  onSave,
}: {
  wick: WickUILib;
  group: ProfileGroup;
  onChange: (group: ProfileGroup) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuModalClose, WuButton, WuInput } = wick;
  return (
    <WuModal open variant="action" size="sm" onOpenChange={(open) => !open && onClose()}>
      <WuModalHeader>{group.id ? 'Edit profile group' : 'New profile group'}</WuModalHeader>
      <WuModalContent>
        <div className={styles.form}>
          <label className={styles.field}>
            Name
            <WuInput
              variant="outlined"
              value={group.name}
              aria-label="Group name"
              onChange={(event) => onChange({ ...group, name: event.target.value })}
            />
          </label>
          <label className={styles.field}>
            Description
            <textarea
              className={styles.textarea}
              value={group.description}
              aria-label="Description"
              onChange={(event) => onChange({ ...group, description: event.target.value })}
            />
          </label>
        </div>
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Cancel</WuModalClose>
        <WuButton onClick={onSave}>{group.id ? 'Save' : 'Add group'}</WuButton>
      </WuModalFooter>
    </WuModal>
  );
}

function SurveyNameModal({
  wick,
  title,
  name,
  onNameChange,
  onClose,
  onSave,
}: {
  wick: WickUILib;
  title: string;
  name: string;
  onNameChange: (name: string) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const { WuModal, WuModalHeader, WuModalContent, WuModalFooter, WuModalClose, WuButton, WuInput } = wick;
  return (
    <WuModal open variant="action" size="sm" onOpenChange={(open) => !open && onClose()}>
      <WuModalHeader>{title}</WuModalHeader>
      <WuModalContent>
        <label className={styles.field}>
          Survey name
          <WuInput
            variant="outlined"
            value={name}
            aria-label="Survey name"
            onChange={(event) => onNameChange(event.target.value)}
          />
        </label>
      </WuModalContent>
      <WuModalFooter>
        <WuModalClose variant="secondary">Cancel</WuModalClose>
        <WuButton onClick={onSave}>Add survey</WuButton>
      </WuModalFooter>
    </WuModal>
  );
}
