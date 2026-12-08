'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { defaultTextAiWidgetSettings, selectTextAiItems, type TextAiWidgetSettings, type TextAiWidgetSettingsProps } from '@/data/text-ai-widget-settings';
import { StandardLoader } from '@/components/ui/StandardLoader';
import { TextAiEmergingBadge } from '@/components/text-ai/TextAiEmergingBadge';
import { TextAiWidgetMenu } from '@/components/text-ai/TextAiWidgetMenu';
import { useWickUILib } from '@/components/ui/useWickUILib';
import {
  TEXT_AI_SUBTHEME_STACKBAR_ROWS,
  type TextAiSentimentBucket,
  type TextAiSentimentDistribution,
  type TextAiThemeSentimentRow,
} from '@/data/mock-text-ai-subtheme-stackbar';
import { isTextAiItemEmerging } from '@/data/text-ai-emerging-status';
import {
  DEFAULT_TEXT_AI_WIDGET_TOP_N,
  limitTextAiWidgetItems,
  type TextAiWidgetTopN,
} from '@/data/mock-text-ai-widget-settings';
import type { TextAiThemePreferences } from '@/data/text-ai-theme-preferences';
import styles from './TextAiSubthemeStackbarWidget.module.css';

const SENTIMENT_BUCKETS: {
  key: TextAiSentimentBucket;
  label: string;
  color: string;
}[] = [
  { key: 'veryNegative', label: 'Very negative', color: '#f42638' },
  { key: 'negative', label: 'Negative', color: '#ff963f' },
  { key: 'mixed', label: 'Mixed', color: '#ffc94b' },
  { key: 'neutral', label: 'Neutral', color: '#ecece1' },
  { key: 'positive', label: 'Positive', color: '#a8d52a' },
  { key: 'veryPositive', label: 'Very positive', color: '#31964a' },
];

interface TextAiSubthemeStackbarWidgetProps extends TextAiWidgetSettingsProps {
  question: string;
  onDelete?: () => void;
  themePreferences: TextAiThemePreferences;
  rows?: TextAiThemeSentimentRow[];
}

function SentimentStackbar({
  distribution,
  label,
  activeBuckets,
  compact = false,
  settings,
}: {
  distribution: TextAiSentimentDistribution;
  label: string;
  activeBuckets: Set<TextAiSentimentBucket>;
  compact?: boolean;
  settings:TextAiWidgetSettings;
}) {
  const visibleBuckets = SENTIMENT_BUCKETS.filter((bucket) =>
    activeBuckets.has(bucket.key)
  );
  const visibleTotal = visibleBuckets.reduce(
    (total, bucket) => total + distribution[bucket.key],
    0
  );
  const ariaSummary = visibleBuckets.map(
    (bucket) => `${bucket.label} ${distribution[bucket.key]}%`
  ).join(', ');

  if (visibleTotal <= 0) {
    return (
      <div
        className={`${styles.stackbar} ${styles.emptyStackbar} ${
          compact ? styles.stackbarCompact : ''
        }`}
        role="img"
        aria-label={`${label} sentiment: no selected sentiment data`}
      >
        No selected sentiment
      </div>
    );
  }

  return (
    <div
      className={`${styles.stackbar} ${compact ? styles.stackbarCompact : ''}`}
      role="img"
      aria-label={`${label} sentiment: ${ariaSummary}`}
    >
      {visibleBuckets.map((bucket) => {
        const value = distribution[bucket.key];
        if (value <= 0) return null;

        return (
          <span
            key={bucket.key}
            className={`${styles.segment} ${
              bucket.key === 'neutral' ? styles.neutralSegment : ''
            }`}
            style={{
              backgroundColor: `var(--dashboard-sentiment-${bucket.key}, ${bucket.color})`,
              color: `var(--dashboard-sentiment-${bucket.key}-text, #111111)`,
              width: settings.orientation==='Vertical'?'100%':`${value}%`,
              height:settings.orientation==='Vertical'?`${value}%`:undefined,
              flexShrink:0,
            }}
            title={`${bucket.label}: ${value.toFixed(settings.precision)}%`}
          >
            {settings.labels && value >= 6 ? `${value.toFixed(settings.precision)}%` : null}
          </span>
        );
      })}
    </div>
  );
}

export function TextAiSubthemeStackbarWidget({
  question,
  onDelete,
  themePreferences, settings, onOpenSettings, preview,
  rows = TEXT_AI_SUBTHEME_STACKBAR_ROWS,
}: TextAiSubthemeStackbarWidgetProps) {
  const s=settings??defaultTextAiWidgetSettings('subtheme-stacked-bar',question);
  const widgetId = useId();
  const wick = useWickUILib();
  const [topN, setTopN] = useState<TextAiWidgetTopN>(DEFAULT_TEXT_AI_WIDGET_TOP_N);
  const [expandedThemeIds, setExpandedThemeIds] = useState<Set<string>>(
    () => new Set()
  );
  const [activeSentimentBuckets, setActiveSentimentBuckets] = useState<
    Set<TextAiSentimentBucket>
  >(() => new Set(SENTIMENT_BUCKETS.map((bucket) => bucket.key)));
  useEffect(()=>{
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setExpandedThemeIds(new Set(s.expanded?rows.map(row=>row.id):[]));
    // Only reset expansion when the preference changes, retaining user choices on data updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[s.expanded]);
  const visibleThemes = useMemo(() => {
    const filtered = rows.flatMap((theme, index) => {
      const themeCandidate = Boolean(theme.emerging);
      const themeApproved =
        !themeCandidate ||
        themePreferences.approvedEmergingNames.includes(theme.label);
      if (!themeApproved) return [];

      const themeEmerging =
        themeCandidate &&
        isTextAiItemEmerging(
          theme.label,
          themeCandidate,
          themePreferences.emergingThemeValidityDays,
          themePreferences.emergingApprovedAtByName[theme.label]
        );
      const approvedSubthemes = theme.subthemes.flatMap((subtheme) => {
        const subthemeCandidate = themeCandidate || Boolean(subtheme.emerging);
        const subthemeApproved =
          !subthemeCandidate ||
          themePreferences.approvedEmergingNames.includes(subtheme.label);
        if (!subthemeApproved) return [];

        return [
          {
            ...subtheme,
            emerging:
              subthemeCandidate &&
              isTextAiItemEmerging(
                subtheme.label,
                subthemeCandidate,
                themePreferences.emergingThemeValidityDays,
                themePreferences.emergingApprovedAtByName[subtheme.label]
              ),
          },
        ];
      });

      return [
        {
          ...theme,
          mentions: theme.mentions ?? Math.max(0, 420 - index * 48),
          emerging: themeEmerging,
          subthemes: approvedSubthemes,
        },
      ];
    });

    const parents = filtered.filter(row => !s.parentIds.length || s.parentIds.includes(row.id));
    const visible = settings
      ? selectTextAiItems(parents, s, row => row.label, row => row.mentions)
      : limitTextAiWidgetItems(parents, topN);
    return visible.map(row => {
      const children = row.subthemes.filter(child =>
        (!s.subthemeIds.length || s.subthemeIds.includes(child.id))
        && (!s.hideEmpty || child.mentions !== 0),
      );
      if (s.childLimit) children.sort((a, b) => (b.mentions ?? 0) - (a.mentions ?? 0));
      return { ...row, subthemes: children.slice(0, s.childLimit || undefined) };
    });
  }, [rows, themePreferences, topN, settings, s]);

  function toggleTheme(themeId: string): void {
    setExpandedThemeIds((current) => {
      const next = new Set(current);
      if (next.has(themeId)) next.delete(themeId);
      else next.add(themeId);
      return next;
    });
  }

  function toggleAllThemes(): void {
    setExpandedThemeIds((current) => {
      const next = new Set(current);
      const allVisibleExpanded = visibleThemes.every((theme) => next.has(theme.id));

      visibleThemes.forEach((theme) => {
        if (allVisibleExpanded) next.delete(theme.id);
        else next.add(theme.id);
      });
      return next;
    });
  }

  function toggleSentiment(bucket: TextAiSentimentBucket): void {
    setActiveSentimentBuckets((current) => {
      const next = new Set(current);
      if (next.has(bucket)) next.delete(bucket);
      else next.add(bucket);
      return next;
    });
  }

  if (!wick) {
    return (
      <article className={`${styles.card} ${s.orientation==='Vertical'?styles.vertical:''}`}>
        <StandardLoader message="Loading widget…" />
      </article>
    );
  }

  const { WuButton } = wick;
  const allThemesExpanded =
    visibleThemes.length > 0 &&
    visibleThemes.every((theme) => expandedThemeIds.has(theme.id));

  return (
    <article className={`${styles.card} ${s.orientation==='Vertical'?styles.vertical:''}`}>
      <header className={`${styles.cardHeader} text-ai-widget-drag-handle`}>
        <h2 className={styles.cardTitle}>{s.showName?s.name:''}</h2>
        <div className={styles.headerActions}>
          <WuButton
            variant="iconOnly"
            size="sm"
            aria-label={allThemesExpanded ? 'Collapse all themes' : 'Expand all themes'}
            title={allThemesExpanded ? 'Collapse all' : 'Expand all'}
            Icon={<span className={allThemesExpanded ? 'wm-shadow-minus' : 'wm-shadow-add'} aria-hidden />}
            onClick={toggleAllThemes}
          />
          <TextAiWidgetMenu
            widgetTitle={question}
            onOpenSettings={onOpenSettings}
            preview={preview}
            topN={topN}
            onTopNChange={setTopN}
            onDelete={onDelete}
          />
        </div>
      </header>

      <div className={styles.tableHeader} aria-hidden>
        <span>Theme</span>
        <span>Sentiment</span>
      </div>

      <div className={styles.rows}>
        {!visibleThemes.length&&<p>No matching themes.</p>}
        {visibleThemes.map((theme) => {
          const expanded = expandedThemeIds.has(theme.id);
          const subthemeRegionId = `${widgetId}-subtheme-stackbar-${theme.id}`;

          return (
            <section className={styles.themeGroup} key={theme.id}>
              <div className={styles.themeRow}>
                <button
                  type="button"
                  className={styles.themeToggle}
                  aria-expanded={expanded}
                  aria-controls={subthemeRegionId}
                  onClick={() => toggleTheme(theme.id)}
                >
                  <span
                    className={expanded ? 'wm-keyboard-arrow-up' : 'wm-keyboard-arrow-down'}
                    aria-hidden
                  />
                  <span>{theme.label}</span>
                  {theme.emerging ? <TextAiEmergingBadge /> : null}
                </button>
                <SentimentStackbar
                  distribution={theme.sentiment}
                  label={theme.label}
                  activeBuckets={activeSentimentBuckets}
                  settings={s}
                />
              </div>

              {expanded ? (
                <div
                  id={subthemeRegionId}
                  className={styles.subthemeRows}
                  aria-label={`${theme.label} sub-themes`}
                >
                  {theme.subthemes.map((subtheme) => (
                    <div className={styles.subthemeRow} key={subtheme.id}>
                      <span className={styles.subthemeLabel}>
                        <span>{subtheme.label}</span>
                        {theme.emerging || subtheme.emerging ? (
                          <TextAiEmergingBadge />
                        ) : null}
                      </span>
                      <SentimentStackbar
                        distribution={subtheme.sentiment}
                        label={subtheme.label}
                        activeBuckets={activeSentimentBuckets}
                  settings={s}
                        compact
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      {s.legend&&<footer className={styles.legend} aria-label="Sentiment legend">
        {SENTIMENT_BUCKETS.map((bucket) => {
          const selected = activeSentimentBuckets.has(bucket.key);

          return (
            <button
              type="button"
              className={`${styles.legendItem} ${
                selected ? '' : styles.legendItemDeselected
              }`}
              key={bucket.key}
              aria-label={`${selected ? 'Hide' : 'Show'} ${bucket.label} sentiment`}
              aria-pressed={selected}
              onClick={() => toggleSentiment(bucket.key)}
            >
              <span
                className={styles.legendSwatch}
                style={{ backgroundColor: `var(--dashboard-sentiment-${bucket.key}, ${bucket.color})` }}
                aria-hidden
              />
              {bucket.label}
            </button>
          );
        })}
      </footer>}
    </article>
  );
}
