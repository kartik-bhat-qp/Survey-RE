'use client';

import type { DataSlicer } from '@/data/mock-data-slicers';

import type { BuiltWidget } from '@/data/ai-widget-builder';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactGridLayout, {
  WidthProvider,
  type Layout,
  type ResizeHandleAxis,
} from 'react-grid-layout/legacy';
import {
  GRID_MARGIN,
  GRID_ROW_HEIGHT,
  MOBILE_GRID_MARGIN,
  MOBILE_GRID_ROW_HEIGHT,
} from '@/data/dashboard-grid-config';
import {
  AI_DASHBOARD_GRID_COLS,
  AI_DASHBOARD_LAYOUT,
  AI_DASHBOARD_WIDGETS,
  DASHBOARD_DEFAULT_WIDGET_W,
  DASHBOARD_DEFAULT_WIDGET_H,
  type AiWidgetConfig,
} from '@/data/mock-ai-widgets';
import {
  DEFAULT_DESIGN_TYPOGRAPHY,
  getDashboardTypographyCssVars,
  type DesignTypographyOptions,
} from '@/components/dashboards/DashboardDesignSettingsTab';
import { DashboardAiInsightsPanel } from '@/components/dashboards/DashboardAiInsightsPanel';
import type { DashboardActiveFilter } from '@/data/mock-dashboard-filters';
import type { DashboardDesign } from '@/data/dashboard-design';
import { DashboardResearchAgentPanel } from '@/components/dashboards/DashboardResearchAgentPanel';
import type { AmChartTypography } from '@/components/charts/amcharts/theme';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { useIsMobile } from '@/hooks/useIsMobile';
import { useBiLicenseRestrictions } from '@/hooks/useBiLicenseRestrictions';
import { stackLayoutSingleColumn, enforceFullWidthWidgets, contentHeightToGridRows } from '@/lib/ai-dashboard-layout';
import { adaptHeatmapQuestions, createDefaultAdvancedHeatmap, type AdvancedHeatmapConfig } from '@/data/advanced-heatmap';
import { getAdvancedHeatmapQuestions } from '@/data/mock-survey-questions';
import { BuiltWidgetCard } from './ai-builder/BuiltWidgetCard';
import { AdvancedHeatmapWidget } from './advanced-heatmap/AdvancedHeatmapWidget';
import { HeatMapBaseline } from '@/components/dashboards/heat-map/HeatMapBaseline';
import { heatMapWidgetStorageKey, discardRetiredHeatMapCollections } from '@/data/heat-map-baseline';
import { DashboardWidgetCard } from '@/components/dashboards/widgets/DashboardWidgetCard';
import { StackWidgetSettings } from '@/components/stacks/StackWidgetSettings';
import { QuestionStackWidget } from '@/components/stacks/QuestionStackWidget';
import { AiWidgetRenderer } from '@/components/dashboards/widgets/AiWidgetRenderer';
import { TimeSeriesDashboardCard } from '@/components/dashboards/widgets/TimeSeriesDashboardCard';
import { WordCloudDashboardCard } from '@/components/dashboards/widgets/WordCloudDashboardCard';
import { DriverAnalysisDashboardCard } from '@/components/dashboards/widgets/DriverAnalysisDashboardCard';
import {
  createDashboardWidgetInsightThread,
  DEFAULT_AI_INSIGHT_REFRESH_FREQUENCY,
  failDashboardWidgetInsightRefresh,
  refreshDashboardWidgetInsightThread,
  type AiInsightRefreshFrequency,
  type DashboardWidgetInsightThread,
} from '@/data/mock-dashboard-ai-insights';
import styles from './AiDashboardCanvas.module.css';

import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const GridLayoutWithWidth = WidthProvider(ReactGridLayout);

const NO_ADDED_WIDGETS: AiWidgetConfig[] = [];

const CHART_BODY_FONT_SIZE_BY_DESIGN_SIZE: Record<string, number> = {
  'extra-small': 11,
  small: 13,
  medium: 15,
  large: 18,
  'extra-large': 21,
};

function renderResizeHandle(
  axis: ResizeHandleAxis,
  ref: React.Ref<HTMLSpanElement>
): React.ReactElement {
  return (
    <span
      ref={ref}
      className={`react-resizable-handle react-resizable-handle-${axis} ${styles.resizeHandle}`}
      aria-label={axis === 's' ? "Resize widget height" : "Resize widget"}
    >
      <span className="wm-resize" />
    </span>
  );
}

interface AiDashboardCanvasProps {
  dataSlicers?:DataSlicer[];
  builtWidgets?: BuiltWidget[];
  onBuiltWidgetChange?: (widget: BuiltWidget) => void;
  advancedHeatmaps?: AdvancedHeatmapConfig[];
  onAdvancedHeatmapChange?: (config: AdvancedHeatmapConfig) => void;
  dashboardId?: number;
  dashboardTabId?: string;
  dashboardDesign?: DashboardDesign;
  dashboardFilter?: DashboardActiveFilter;
  designTypography?: DesignTypographyOptions;
  insightRefreshFrequency?: AiInsightRefreshFrequency;
  globalInsightRefreshVersion?: number;
  globalInsightRefreshTargetWidgetIds?: string[];
  globalInsightRefreshFailedWidgetIds?: string[];
  lastAiInsightsRefreshAt?: string;
  onInsightsRefreshed?: (widgetId: string, refreshedAt: string) => void;
  /** Widgets added from the Add widget flow — appended below the seeded widgets. */
  addedWidgets?: AiWidgetConfig[];
  includeSeedWidgets?: boolean;
  onStackWidgetChange?: (widget: AiWidgetConfig) => void;
  /** Dashboard name used in the Research agent opening summary. */
  dashboardName?: string;
  readOnly?: boolean;
  renderWidget?: (widget: AiWidgetConfig) => React.ReactNode;
  renderWidgetActions?: (widget: AiWidgetConfig) => React.ReactNode;
  footer?: React.ReactNode;
}

export function AiDashboardCanvas({
  dataSlicers,
  builtWidgets = [], onBuiltWidgetChange,
  advancedHeatmaps: addedAdvancedHeatmaps = [], onAdvancedHeatmapChange,
  dashboardId = 0,
  dashboardTabId = 'tab-1',
  dashboardDesign,
  dashboardFilter,
  designTypography = DEFAULT_DESIGN_TYPOGRAPHY,
  insightRefreshFrequency = DEFAULT_AI_INSIGHT_REFRESH_FREQUENCY,
  globalInsightRefreshVersion = 0,
  globalInsightRefreshTargetWidgetIds,
  globalInsightRefreshFailedWidgetIds = [],
  lastAiInsightsRefreshAt = '2026-09-01T06:30:00.000Z',
  onInsightsRefreshed,
  addedWidgets = NO_ADDED_WIDGETS,
  includeSeedWidgets = true, onStackWidgetChange,
  dashboardName = 'this dashboard',
  readOnly = false,
  renderWidget,
  renderWidgetActions,
  footer,
}: AiDashboardCanvasProps) {
  const { showToast } = useWuShowToast();
  const [stackSettingsId, setStackSettingsId] = useState<string | null>(null);
  const stackSettingsWidget = addedWidgets.find(widget => widget.id === stackSettingsId);
  const [defaultAdvancedHeatmap, setDefaultAdvancedHeatmap] = useState(() => createDefaultAdvancedHeatmap(adaptHeatmapQuestions(getAdvancedHeatmapQuestions(1))));
  const advancedHeatmaps = useMemo(() => [...(includeSeedWidgets ? [defaultAdvancedHeatmap] : []), ...addedAdvancedHeatmaps.filter(w => w.id !== defaultAdvancedHeatmap.id)], [defaultAdvancedHeatmap, addedAdvancedHeatmaps, includeSeedWidgets]);
  const isMobile = useIsMobile();
  const showLicenseRestrictions = useBiLicenseRestrictions();
  const [desktopLayout, setDesktopLayout] = useState<Layout>(() => includeSeedWidgets ? AI_DASHBOARD_LAYOUT : []);
  const [activeInsightWidgetId, setActiveInsightWidgetId] = useState<string | null>(null);
  const [researchAgentOpen, setResearchAgentOpen] = useState(false);
  const [refreshingWidgetId, setRefreshingWidgetId] = useState<string | null>(null);
  const [insightThreads, setInsightThreads] = useState<Record<string, DashboardWidgetInsightThread>>(
    () =>
      Object.fromEntries(
        AI_DASHBOARD_WIDGETS.map((widget) => [
          widget.id,
          createDashboardWidgetInsightThread(widget.id, lastAiInsightsRefreshAt),
        ])
      )
  );
  const previousGlobalRefreshVersion = useRef(globalInsightRefreshVersion);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [driverHeights, setDriverHeights] = useState<Record<string, number>>({});
  const resizingLayout = useRef<Layout | null>(null);
  const previousAdvancedCount = useRef(advancedHeatmaps.length);
  useEffect(() => {
    if (advancedHeatmaps.length > previousAdvancedCount.current) {
      const id = advancedHeatmaps.at(-1)?.id;
      if (id) requestAnimationFrame(() => canvasRef.current?.querySelector(`[data-widget-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }
    previousAdvancedCount.current = advancedHeatmaps.length;
  }, [advancedHeatmaps]);

  useEffect(() => {
    try { discardRetiredHeatMapCollections(window.localStorage); } catch { /* Read-only/blocked storage does not affect fixed widgets. */ }
  }, []);
  const fullWidthIds = useMemo(() => new Set([...AI_DASHBOARD_WIDGETS, ...addedWidgets]
    .filter(widget => widget.type === 'driver-analysis').map(widget => widget.id)), [addedWidgets]);
  // Observe natural card height, independent of its current grid allocation.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let frame = 0;
    const cards = [...fullWidthIds].flatMap(id => {
      const element = [...canvas.querySelectorAll<HTMLElement>('[data-widget-id]')]
        .find(node => node.dataset.widgetId === id)?.querySelector<HTMLElement>('article');
      return element ? [{ id, element }] : [];
    });
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = Object.fromEntries(cards.map(({ id, element }) => [id, Math.ceil(element.getBoundingClientRect().height)]));
        setDriverHeights(current => Object.keys(next).length === Object.keys(current).length &&
          Object.entries(next).every(([id, height]) => current[id] === height) ? current : next);
      });
    };
    const observer = new ResizeObserver(measure);
    cards.forEach(({ element }) => observer.observe(element));
    measure();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [fullWidthIds, isMobile]);
  const displayLayout = useMemo(() => {
    const seeded = AI_DASHBOARD_LAYOUT.filter(item => AI_DASHBOARD_WIDGETS.some(widget => widget.id === item.i));
    const layout = includeSeedWidgets ? [...desktopLayout, ...seeded.filter(item => !desktopLayout.some(saved => saved.i === item.i))]
      : desktopLayout.filter(item => !seeded.some(seed => seed.i === item.i) && item.i !== defaultAdvancedHeatmap.id);
    for (const widget of [...advancedHeatmaps, ...builtWidgets]) {
      if (!layout.some(item => item.i === widget.id)) {
        const bottom = layout.reduce((lowest, item) => Math.max(lowest, item.y + item.h), 0);
        layout.push({ i: widget.id, x: 0, y: bottom, w: DASHBOARD_DEFAULT_WIDGET_W, h: DASHBOARD_DEFAULT_WIDGET_H, minW: 2, minH: 4 });
      }
    }
    const heights = Object.fromEntries(Object.entries(driverHeights).map(([id, height]) => [id,
      contentHeightToGridRows(height, isMobile ? MOBILE_GRID_ROW_HEIGHT : GRID_ROW_HEIGHT,
        isMobile ? MOBILE_GRID_MARGIN[1] : GRID_MARGIN[1]),
    ]));
    return isMobile ? stackLayoutSingleColumn(enforceFullWidthWidgets(layout, fullWidthIds, 1), heights)
      : enforceFullWidthWidgets(layout, fullWidthIds, AI_DASHBOARD_GRID_COLS, heights);
  }, [isMobile, desktopLayout, advancedHeatmaps, builtWidgets, fullWidthIds, driverHeights, includeSeedWidgets, defaultAdvancedHeatmap.id]);
  const widgetById = useMemo(
    () =>
      new Map(
        [...(includeSeedWidgets ? AI_DASHBOARD_WIDGETS : []), ...addedWidgets].map((widget) => [widget.id, widget])
      ),
    [addedWidgets, includeSeedWidgets]
  );

  const [previousAddedWidgets, setPreviousAddedWidgets] = useState<AiWidgetConfig[] | null>(null);
  // Initialize newly supplied widgets before children render their insight controls.
  if (addedWidgets !== previousAddedWidgets) {
    setPreviousAddedWidgets(addedWidgets);
    setDesktopLayout((current) => {
      const missing = addedWidgets.filter(
        (widget) => !current.some((item) => item.i === widget.id)
      );
      if (missing.length === 0) return current;
      let nextY = current.reduce((lowest, item) => Math.max(lowest, item.y + item.h), 0);
      return [
        ...current,
        ...missing.map((widget) => {
          const item = {
            i: widget.id,
            x: 0,
            y: nextY,
            w: DASHBOARD_DEFAULT_WIDGET_W,
            h: widget.type === 'driver-analysis' ? 11 : DASHBOARD_DEFAULT_WIDGET_H,
            minW: 2,
            minH: 4,
          };
          nextY += item.h;
          return item;
        }),
      ];
    });

    setInsightThreads((current) => {
      const missing = addedWidgets.filter((widget) => !current[widget.id]);
      if (missing.length === 0) return current;
      return {
        ...current,
        ...Object.fromEntries(
          missing.map((widget) => [
            widget.id,
            createDashboardWidgetInsightThread(widget.id, lastAiInsightsRefreshAt),
          ])
        ),
      };
    });
  }

  const handleLayoutChange = useCallback(
    (nextLayout: Layout) => {
      if (isMobile) return;
      setDesktopLayout(enforceFullWidthWidgets(nextLayout, fullWidthIds, AI_DASHBOARD_GRID_COLS));
    },
    [isMobile, fullWidthIds]
  );

  const notifyChartsResize = useCallback(() => {
    window.dispatchEvent(new Event('resize'));
  }, []);

  const layoutStorageKey = `survey-re:dashboard-layout:v2:${dashboardId}:${dashboardTabId}`;
  useEffect(() => {
    if (readOnly) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(layoutStorageKey) ?? 'null');
        if (!Array.isArray(saved)) return;
        const available = new Set([...AI_DASHBOARD_WIDGETS, ...addedWidgets, ...advancedHeatmaps, ...builtWidgets].map(widget => widget.id));
        const restored = saved.filter((item): item is { i: string; x: number; y: number; w: number; h: number } =>
          item && typeof item.i === 'string' && available.has(item.i) && [item.x, item.y, item.w, item.h].every(Number.isInteger) && item.x >= 0 && item.y >= 0 && item.w >= 2 && item.w <= AI_DASHBOARD_GRID_COLS && item.x + item.w <= AI_DASHBOARD_GRID_COLS && item.h >= 4
        ).map(item => ({ ...item, minW: 2, minH: 4 }));
        setDesktopLayout(current => [...restored, ...current.filter(item => !restored.some(savedItem => savedItem.i === item.i))]);
      } catch { /* Invalid saved layouts fall back to the defaults. */ }
    });
    return () => { active = false; };
    // Hydrate once per dashboard tab; later widget additions keep their current layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutStorageKey, readOnly]);

  const saveLayout = useCallback((layout: Layout) => {
    if (isMobile || readOnly) return;
    const constrained = enforceFullWidthWidgets(layout, fullWidthIds, AI_DASHBOARD_GRID_COLS);
    setDesktopLayout(constrained);
    try { localStorage.setItem(layoutStorageKey, JSON.stringify(constrained.map(({ i, x, y, w, h }) => ({ i, x, y, w, h })))); } catch { /* Layout remains available for this session. */ }
  }, [isMobile, readOnly, layoutStorageKey, fullWidthIds]);

  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return;

    const observer = new ResizeObserver(() => {
      notifyChartsResize();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [notifyChartsResize]);

  useEffect(() => {
    notifyChartsResize();
  }, [isMobile, notifyChartsResize]);

  useEffect(() => {
    if (previousGlobalRefreshVersion.current === globalInsightRefreshVersion) return;
    previousGlobalRefreshVersion.current = globalInsightRefreshVersion;
    const targetWidgetIds = new Set(
      globalInsightRefreshTargetWidgetIds ?? AI_DASHBOARD_WIDGETS.map((widget) => widget.id)
    );
    const failedWidgetIds = new Set(globalInsightRefreshFailedWidgetIds);
    setInsightThreads((current) =>
      Object.fromEntries(
        Object.entries(current).map(([widgetId, thread]) => {
          if (!targetWidgetIds.has(widgetId)) return [widgetId, thread];
          return [
            widgetId,
            failedWidgetIds.has(widgetId)
              ? failDashboardWidgetInsightRefresh(thread, lastAiInsightsRefreshAt)
              : refreshDashboardWidgetInsightThread(
                  thread,
                  lastAiInsightsRefreshAt,
                  'dashboard'
                ),
          ];
        })
      )
    );
  }, [
    globalInsightRefreshFailedWidgetIds,
    globalInsightRefreshTargetWidgetIds,
    globalInsightRefreshVersion,
    lastAiInsightsRefreshAt,
  ]);

  const refreshWidgetInsight = useCallback(
    (widgetId: string) => {
      if (refreshingWidgetId) return;
      setRefreshingWidgetId(widgetId);
      window.setTimeout(() => {
        const refreshedAt = new Date().toISOString();
        setInsightThreads((current) => ({
          ...current,
          [widgetId]: refreshDashboardWidgetInsightThread(current[widgetId], refreshedAt),
        }));
        setRefreshingWidgetId(null);
        onInsightsRefreshed?.(widgetId, refreshedAt);
        showToast({
          message: 'AI insight refreshed. The previous AI insight moved to Past runs.',
          variant: 'success',
        });
      }, 700);
    },
    [onInsightsRefreshed, refreshingWidgetId, showToast]
  );

  const addUserInsight = useCallback((widgetId: string, text: string) => {
    setInsightThreads((current) => {
      const thread = current[widgetId];
      return {
        ...current,
        [widgetId]: {
          ...thread,
          items: [
            ...thread.items,
            {
              id: `${widgetId}-user-${Date.now()}`,
              kind: 'user',
              author: 'Prabal Gupta',
              initials: 'PG',
              text,
              createdAtLabel: 'Just now',
              likes: 0,
              comments: [],
            },
          ],
        },
      };
    });
  }, []);

  const addInsightComment = useCallback((widgetId: string, insightId: string, text: string) => {
    setInsightThreads((current) => {
      const thread = current[widgetId];
      return {
        ...current,
        [widgetId]: {
          ...thread,
          items: thread.items.map((item) =>
            item.id === insightId
              ? {
                  ...item,
                  comments: [
                    ...item.comments,
                    {
                      id: `${insightId}-comment-${Date.now()}`,
                      author: 'Prabal Gupta',
                      initials: 'PG',
                      text,
                      createdAtLabel: 'Just now',
                    },
                  ],
                }
              : item
          ),
        },
      };
    });
  }, []);

  const toggleInsightLike = useCallback((widgetId: string, insightId: string) => {
    setInsightThreads((current) => {
      const thread = current[widgetId];
      return {
        ...current,
        [widgetId]: {
          ...thread,
          items: thread.items.map((item) => {
            if (item.id !== insightId) return item;
            const likedByViewer = !(item.likedByViewer ?? false);
            return {
              ...item,
              likedByViewer,
              likes: Math.max(0, item.likes + (likedByViewer ? 1 : -1)),
            };
          }),
        },
      };
    });
  }, []);

  const gridCols = isMobile ? 1 : AI_DASHBOARD_GRID_COLS;
  const rowHeight = isMobile ? MOBILE_GRID_ROW_HEIGHT : GRID_ROW_HEIGHT;
  const margin = isMobile ? MOBILE_GRID_MARGIN : GRID_MARGIN;
  const typographyStyle = useMemo(
    () => getDashboardTypographyCssVars(designTypography),
    [designTypography]
  );
  const chartTypography = useMemo<AmChartTypography>(
    () => ({
      fontFamily: designTypography.fontFamily.value,
      fontSize:
        CHART_BODY_FONT_SIZE_BY_DESIGN_SIZE[designTypography.fontSize.value] ?? 13,
      fontStyle: designTypography.fontStyle.value === 'italic' ? 'italic' : 'normal',
      fontWeight: designTypography.fontStyle.value === 'bold' ? '600' : '400',
    }),
    [designTypography]
  );

  return (
    <div
      ref={canvasRef}
      className={`${styles.canvas} ${isMobile ? styles.canvasMobile : ''} ${readOnly ? styles.readOnly : ''}`}
      style={typographyStyle}
    >
      <GridLayoutWithWidth
        key={isMobile ? 'mobile' : 'desktop'}
        className={styles.gridLayout}
        layout={displayLayout}
        cols={gridCols}
        rowHeight={rowHeight}
        margin={margin}
        containerPadding={[0, 0]}
        compactType="vertical"
        onLayoutChange={readOnly ? undefined : handleLayoutChange}
        onResizeStart={() => { resizingLayout.current = null; }}
        onResize={layout => { resizingLayout.current = layout; notifyChartsResize(); }}
        onResizeStop={layout => { saveLayout(resizingLayout.current ?? layout); resizingLayout.current = null; notifyChartsResize(); }}
        onDragStop={saveLayout}
        isDraggable={!isMobile && !readOnly}
        isResizable={!isMobile && !readOnly}
        resizeHandles={isMobile || readOnly ? [] : ['se']}
        resizeHandle={isMobile || readOnly ? undefined : renderResizeHandle}
        draggableHandle={isMobile || readOnly ? undefined : `.${styles.dragHandle}`}
        draggableCancel={`.${styles.resizeHandle}, .dashboard-widget-actions, button, input, select, textarea, a, [role="slider"]`}
      >
        {displayLayout.map((item) => {
          const built = builtWidgets.find(widget => widget.id === item.i);
          if (built) return <div key={built.id} className={styles.gridItem} data-widget-id={built.id}><BuiltWidgetCard widget={built} onChange={readOnly ? undefined : onBuiltWidgetChange} dashboardFilter={dashboardFilter} dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle} /></div>;
          const advanced = advancedHeatmaps.find(widget => widget.id === item.i);
          if (advanced) return <div key={advanced.id} className={styles.gridItem} data-widget-id={advanced.id}><AdvancedHeatmapWidget config={advanced} onChange={next => { if (next.id === defaultAdvancedHeatmap.id) setDefaultAdvancedHeatmap(next); else onAdvancedHeatmapChange?.(next); }} dashboardFilter={dashboardFilter} dashboardDesign={dashboardDesign} dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle} /></div>;
          const widget = widgetById.get(item.i);
          if (!widget) return null;

          return (
            <div key={widget.id} className={`${styles.gridItem} ${widget.type === 'driver-analysis' ? styles.autoHeightGridItem : ''}`} data-widget-id={widget.id}>
              {widget.questionStack ? <DashboardWidgetCard title={widget.title} showInsights={false} shared={readOnly} onOpenSettings={onStackWidgetChange ? () => setStackSettingsId(widget.id) : undefined} dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle}><QuestionStackWidget config={widget.questionStack} dashboardFilter={dashboardFilter} dataSlicers={dataSlicers} /></DashboardWidgetCard> : !renderWidget && (widget.type === 'segment-trend' || widget.type === 'scoring-trend' || widget.type === 'response-timeline') ? <TimeSeriesDashboardCard key={`${dashboardId}:${dashboardTabId}:${widget.id}`} kind={widget.type} title={widget.title} widgetId={widget.id} dashboardDesign={dashboardDesign} selection={dashboardFilter?.dateSelection} dashboardFilter={dashboardFilter} dataSlicers={dataSlicers} typography={chartTypography} storageKey={`survey-re:time-series:${dashboardId}:${dashboardTabId}:${widget.id}`} dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle} readOnly={readOnly} onOpenInsights={readOnly ? undefined : () => setActiveInsightWidgetId(widget.id)} insightCount={insightThreads[widget.id]?.items.length ?? 0} /> : widget.type === 'heat-map' && !renderWidget ? <HeatMapBaseline dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle} dashboardDesign={dashboardDesign} dashboardFilter={dashboardFilter} key={heatMapWidgetStorageKey(dashboardId, dashboardTabId, widget.id)} embedded readOnly={readOnly} initialName={widget.title} storageKey={heatMapWidgetStorageKey(dashboardId, dashboardTabId, widget.id)} /> : widget.type === 'wordcloud' ? <WordCloudDashboardCard shared={readOnly} dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle} /> : widget.type === 'driver-analysis' ? (
                <DriverAnalysisDashboardCard
                  key={`${dashboardId}:${dashboardTabId}:${widget.id}`}
                  widgetId={`${dashboardId}:${dashboardTabId}:${widget.id}`}
                  title={widget.title}
                  dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle}
                  shared={readOnly}
                  actions={renderWidgetActions?.(widget) ?? (readOnly ? null : undefined)}
                  insightCount={insightThreads[widget.id]?.items.length ?? 0}
                  onOpenInsights={readOnly ? undefined : () => setActiveInsightWidgetId(widget.id)}
                  driverAnalysis={widget.driverAnalysis}
                  dashboardDesign={dashboardDesign}
                  typography={chartTypography}
                />
              ) : <>
              <DashboardWidgetCard
                title={widget.title}
                dragHandleClassName={isMobile || readOnly ? undefined : styles.dragHandle}
                shared={readOnly}
                actions={renderWidgetActions?.(widget) ?? (readOnly ? null : undefined)}
                insightCount={insightThreads[widget.id]?.items.length ?? 0}
                onOpenInsights={readOnly ? undefined : () => setActiveInsightWidgetId(widget.id)}
                showDiamond={
                  showLicenseRestrictions &&
                  (widget.id === 'w-nps-benchmark' ||
                    widget.id === 'w-mean' ||
                    widget.id === 'w-comparative-bar' ||
                    widget.id === 'w-segment-trend')
                }
              >
                {renderWidget ? renderWidget(widget) : <AiWidgetRenderer
                  dateSelection={dashboardFilter?.dateSelection}
                  widgetId={widget.id}
                  type={widget.type}
                  typography={chartTypography}
                />}
              </DashboardWidgetCard>
              </>}
            </div>
          );
        })}
      </GridLayoutWithWidth>
      {footer}
      {!readOnly && !researchAgentOpen ? (
        <button
          type="button"
          className={styles.aiFab}
          aria-label="Research agent"
          title="Research agent"
          onClick={() => setResearchAgentOpen(true)}
        >
          <span className="wc-ai" />
        </button>
      ) : null}

      {!readOnly ? (
        <DashboardResearchAgentPanel
          open={researchAgentOpen}
          dashboardName={dashboardName}
          onClose={() => setResearchAgentOpen(false)}
        />
      ) : null}

      {!readOnly && stackSettingsWidget?.questionStack && <StackWidgetSettings
        key={stackSettingsWidget.id} widget={stackSettingsWidget} config={stackSettingsWidget.questionStack}
        onClose={() => setStackSettingsId(null)}
        onSave={widget => { onStackWidgetChange?.(widget); setStackSettingsId(null); }}
      />}
      {!readOnly && activeInsightWidgetId ? (() => {
        const activeWidget = widgetById.get(activeInsightWidgetId);
        const activeThread = insightThreads[activeInsightWidgetId];
        if (!activeWidget || !activeThread) return null;
        return (
          <DashboardAiInsightsPanel
            widget={activeWidget}
            thread={activeThread}
            refreshFrequency={insightRefreshFrequency}
            dashboardRefreshAnchorAt={lastAiInsightsRefreshAt}
            refreshing={refreshingWidgetId === activeInsightWidgetId}
            onClose={() => setActiveInsightWidgetId(null)}
            onRefresh={() => refreshWidgetInsight(activeInsightWidgetId)}
            onToggleLike={(insightId) =>
              toggleInsightLike(activeInsightWidgetId, insightId)
            }
            onAddInsight={(text) => addUserInsight(activeInsightWidgetId, text)}
            onAddComment={(insightId, text) =>
              addInsightComment(activeInsightWidgetId, insightId, text)
            }
          />
        );
      })() : null}
    </div>
  );
}
