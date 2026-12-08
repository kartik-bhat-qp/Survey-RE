'use client';
import type { TextAiAddedWidget } from '@/components/text-ai/TextAiDashboardCanvas';
import { CENSORED_CONFIGURATION_EVENT, isCensoredSubthemesEnabled, syncCensoredResponses } from '@/data/text-ai-censored-subthemes';
import { parseCodeFrames } from '@/data/text-ai-code-frame-drafts';
import { MOCK_TEXT_AI_PENDING_RESPONSES } from '@/data/mock-text-ai-pending-responses';
import { getTextAiLanguageDemo } from '@/data/mock-text-ai-language-demos';

import { use, useEffect, useMemo, useState } from 'react';
import { EMPTY_TEXT_AI_FILTER, type TextAiResponseFilter } from '@/data/text-ai-widget-settings';
import Link from 'next/link';
import { useBiProductBasePath, withBiProductBasePath } from '@/hooks/useBiProductBasePath';
import { DEFAULT_DASHBOARD_DESIGN, getTextAiDashboardDesign, saveTextAiDashboardDesign, type DashboardDesign } from '@/data/dashboard-design';
import { useRouter } from 'next/navigation';
import { TextAiAddWidgetModal } from '@/components/text-ai/TextAiAddWidgetModal';
import { TextAiDashboardCanvas } from '@/components/text-ai/TextAiDashboardCanvas';
import { TextAiDashboardSettingsModal } from '@/components/text-ai/TextAiDashboardSettingsModal';
import { TextAiDashboardToolbar } from '@/components/text-ai/TextAiDashboardToolbar';
import { useTextAiResponseLanguage } from '@/components/text-ai/TextAiResponseLanguageButton';
import { TextAiShareModal } from '@/components/text-ai/TextAiShareModal';
import { useTextAiDashboardShare } from '@/hooks/useTextAiDashboardShare';
import type { TextAiSharedCanvasState, TextAiSharedDashboard } from '@/data/text-ai-sharing';
import type { TextAiAnalysisQuestion } from '@/data/mock-text-ai-questions';
import type { TextAiWidgetChartTypeId } from '@/data/mock-text-ai-widget-chart-types';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageContainer } from '@/components/ui/PageContainer';
import { StandardLoader } from '@/components/ui/StandardLoader';
import { useWickUILib } from '@/components/ui/useWickUILib';
import { getTextAiDashboardById, textAiDashboardCatalog } from '@/data/get-text-ai-dashboard-by-id';
import { useMounted } from '@/hooks/useMounted';
import { saveRuntimeTextAiDashboard } from '@/data/text-ai-dashboard-runtime';
import {
  createDefaultSegmentFilterState,
  type TextAiSegmentFilterState,
} from '@/data/mock-text-ai-segment-filters';
import { MOCK_TEXT_AI_ANALYSIS_QUESTIONS } from '@/data/mock-text-ai-questions';
import type { TextAiDashboardQuestion } from '@/data/mock-text-ai-dashboards';
import {
  createTextAiComparativeChartWidget,
  type TextAiTopicSegmentWidget,
} from '@/data/mock-text-ai-topic-segment-widget';
import { createDefaultTextAiKpiWidget, validateTextAiKpiConfig, type TextAiKpiConfig, type TextAiKpiWidgetInstance } from '@/data/mock-text-ai-kpi-by-theme';
import type { TextAiSubthemeTrendWidgetInstance } from '@/data/mock-text-ai-subtheme-trend';
import {
  getTextAiThemePreferences,
  TEXT_AI_THEME_PREFERENCES_EVENT,
  type TextAiThemePreferences,
} from '@/data/text-ai-theme-preferences';

function resolveDashboardQuestions(
  dashboardId: number,
  questions: TextAiDashboardQuestion[] | undefined
): TextAiDashboardQuestion[] {
  if (questions?.length) return questions;

  return MOCK_TEXT_AI_ANALYSIS_QUESTIONS.map((question, index) => ({
    id: `dashboard-${dashboardId}-${question.code}`,
    text: question.text,
    creditsUsed: 880 + index * 73,
  }));
}

function TextAiDashboardDetailContent({ numericId }: { numericId: number }) {
  const router = useRouter();
  const textAiPath = withBiProductBasePath(useBiProductBasePath(), '/text-ai');
  const wick = useWickUILib();
  const dashboard = getTextAiDashboardById(numericId);
  const languageDemo = getTextAiLanguageDemo(numericId);
  const initialQuestions = resolveDashboardQuestions(numericId, dashboard?.questions);
  const [responseFilter,setResponseFilter]=useState<TextAiResponseFilter>({...EMPTY_TEXT_AI_FILTER});
  const [name, setName] = useState(dashboard?.name ?? 'Untitled');
  const [availableQuestions, setAvailableQuestions] =
    useState<TextAiDashboardQuestion[]>(initialQuestions);
  const [selectedQuestion, setSelectedQuestion] = useState<TextAiDashboardQuestion>(
    initialQuestions[0]
  );
  const [segmentFilters, setSegmentFilters] = useState<TextAiSegmentFilterState>(
    () => dashboard?.segmentFilters ?? createDefaultSegmentFilterState()
  );
  const [processedResponseIds, setProcessedResponseIds] = useState<string[]>(() => dashboard?.processedResponseIds ?? []);
  const [design, setDesign] = useState<DashboardDesign>(DEFAULT_DASHBOARD_DESIGN);
  useEffect(() => {
    // Restore browser-only persisted settings after hydration, keeping SSR deterministic.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDesign(getTextAiDashboardDesign(numericId));
  }, [numericId]);
  function saveDesign(next: DashboardDesign): boolean {
    const saved = saveTextAiDashboardDesign(numericId, next);
    if (saved) setDesign(next);
    return saved;
  }
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const responseLanguage = useTextAiResponseLanguage(languageDemo?.outputLanguage.name);
  const [shareCanvas, setShareCanvas] = useState<TextAiSharedCanvasState | null>(null);
  const [addWidgetOpen, setAddWidgetOpen] = useState(false);
  const [addedTopicSegmentWidgets, setAddedTopicSegmentWidgets] = useState<
    TextAiTopicSegmentWidget[]
  >([]);
  const [addedWidgets, setAddedWidgets] = useState<TextAiAddedWidget[]>([]);
  const kpiStorageKey = `text-ai-kpi-widgets:v1:${numericId}`;
  const [addedKpiWidgets, setAddedKpiWidgets] = useState<
    TextAiKpiWidgetInstance[]
  >(() => [createDefaultTextAiKpiWidget(
    initialQuestions[0].text,
    dashboard?.creationPreferences?.dataSourceType.toLowerCase().includes('dataset') ? 'dataset' : 'survey',
  )]);
  const [addedSubthemeTrendWidgets, setAddedSubthemeTrendWidgets] = useState<
    TextAiSubthemeTrendWidgetInstance[]
  >([]);
  const [collectionReady,setCollectionReady]=useState(false);
  const [collectionError,setCollectionError]=useState('');
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(kpiStorageKey) ?? 'null');
      if (!Array.isArray(stored)) return;
      const valid = stored.filter((widget: TextAiKpiWidgetInstance) => {
        try {
          return typeof widget.id === 'string' && typeof widget.question === 'string'
            && widget.config && !validateTextAiKpiConfig(widget.config);
        } catch {
          return false;
        }
      });
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (valid.length) setAddedKpiWidgets(valid);
    } catch { /* Keep the default KPI when its saved collection is unavailable. */ }
  }, [kpiStorageKey]);

  function saveKpiWidgets(next: TextAiKpiWidgetInstance[]): boolean {
    try {
      localStorage.setItem(kpiStorageKey, JSON.stringify(next));
      setAddedKpiWidgets(next);
      return true;
    } catch {
      return false;
    }
  }

  function updateKpiWidget(widgetId: string, config: TextAiKpiConfig): boolean {
    return saveKpiWidgets(addedKpiWidgets.map(widget =>
      widget.id === widgetId ? { ...widget, config, kpiId: config.questionId } : widget,
    ));
  }
  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem(`text-ai-widget-collection:v1:${numericId}`)??'null');
      if(saved&&typeof saved==='object') {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if(Array.isArray(saved.widgets))setAddedWidgets(saved.widgets.filter((v:TextAiAddedWidget)=>v&&typeof v.id==='string'&&typeof v.question==='string'&&['gauge','theme-stacked-bar','subtheme-stacked-bar','bubble-chart','text-viewer','trend-line','subtheme-comparative-chart','text-summary'].includes(v.chartType)));
        if(Array.isArray(saved.comparisons))setAddedTopicSegmentWidgets(saved.comparisons.filter((v:{id:string;question:string})=>v&&typeof v.id==='string'&&typeof v.question==='string').map((v:{id:string;question:string})=>({...createTextAiComparativeChartWidget(v.question),id:v.id})));
        if(Array.isArray(saved.questions))setAvailableQuestions(saved.questions.filter((v:TextAiDashboardQuestion)=>v&&typeof v.id==='string'&&typeof v.text==='string'));
        if(saved.selected&&typeof saved.selected.id==='string'&&typeof saved.selected.text==='string')setSelectedQuestion(saved.selected);
      }
    } catch { /* Invalid collection keeps the existing default dashboard. */ }
    setCollectionReady(true);
  },[numericId]);
  useEffect(()=>{
    if(!collectionReady)return;
    try {localStorage.setItem(`text-ai-widget-collection:v1:${numericId}`,JSON.stringify({widgets:addedWidgets,comparisons:addedTopicSegmentWidgets.map(({id,question})=>({id,question})),questions:availableQuestions,selected:selectedQuestion}));}
    catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCollectionError('New widgets could not be saved in this browser. Keep this page open to retain them.');
    }
  },[numericId,collectionReady,addedWidgets,addedTopicSegmentWidgets,availableQuestions,selectedQuestion]);
  const [themePreferences, setThemePreferences] = useState<TextAiThemePreferences>({
    approvedEmergingNames: [],
    emergingApprovedAtByName: {},
    emergingThemeValidityDays: 30,
    showThemesWithNoResponses: true,
    showCensoredSubthemes: true,
  });

  useEffect(() => {
    const refreshPreferences = () =>
      setThemePreferences(getTextAiThemePreferences(numericId));
    refreshPreferences();
    window.addEventListener(TEXT_AI_THEME_PREFERENCES_EVENT, refreshPreferences);
    window.addEventListener('storage', refreshPreferences);
    return () => {
      window.removeEventListener(
        TEXT_AI_THEME_PREFERENCES_EVENT,
        refreshPreferences
      );
      window.removeEventListener('storage', refreshPreferences);
    };
  }, [numericId]);

  const questionIndex = availableQuestions.findIndex(question => question.id === selectedQuestion.id);
  const censoredSubthemesEnabled = isCensoredSubthemesEnabled(dashboard);
  const syncedCensoredResponses = dashboard?.syncedCensoredResponses;
  const shareDashboard = useMemo<TextAiSharedDashboard | null>(() => collectionReady && shareCanvas ? ({
    name, selectedQuestion, questionIndex,
    responseFilter, widgets: addedWidgets, comparisons: addedTopicSegmentWidgets.map(({ id, question }) => ({ id, question })),
    kpis: addedKpiWidgets, trends: addedSubthemeTrendWidgets, censoredSubthemesEnabled, syncedCensoredResponses,
    canvas: shareCanvas,
  }) : null, [addedKpiWidgets, addedSubthemeTrendWidgets, addedTopicSegmentWidgets, addedWidgets, censoredSubthemesEnabled,
    collectionReady, name, questionIndex, responseFilter, selectedQuestion, shareCanvas, syncedCensoredResponses]);
  const [sharing, setSharing] = useTextAiDashboardShare(numericId);

  if (!dashboard) {
    if (!wick) {
      return (
        <PageContainer>
          <StandardLoader message="Loading dashboard…" />
        </PageContainer>
      );
    }

    const { WuButton } = wick;

    return (
      <PageContainer>
        <EmptyState
          icon="wc-ai"
          title="TextAI dashboard cannot be loaded."
          description="This dashboard may have been deleted or you do not have access."
          action={
            <Link href={textAiPath}>
              <WuButton>Back to TextAI dashboards</WuButton>
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const currentDashboard = dashboard;

  function handleProcessResponses(nextFilters: TextAiSegmentFilterState, responseIds: string[]): void {
    const key = `bi-stats-text-ai-configuration-v2:${numericId}`;
    const raw = localStorage.getItem(key);
    const configuration = raw ? JSON.parse(raw) : { assignments: {}, codeFrames: {}, censoredReleases: {} };
    const synced = syncCensoredResponses(currentDashboard, availableQuestions.map(question => question.id), MOCK_TEXT_AI_PENDING_RESPONSES.filter(response => responseIds.includes(response.id)), parseCodeFrames(configuration.codeFrames));
    localStorage.setItem(key, JSON.stringify({ ...configuration, codeFrames: synced.codeFrames }));
    const nextProcessedIds = [...new Set([...processedResponseIds, ...responseIds])];
    setSegmentFilters(nextFilters);
    setProcessedResponseIds(nextProcessedIds);
    saveRuntimeTextAiDashboard({
      ...synced.dashboard,
      name,
      segmentFilters: nextFilters,
      processedResponseIds: nextProcessedIds,
    });
    window.dispatchEvent(new CustomEvent(CENSORED_CONFIGURATION_EVENT));
  }

  function handleAddWidget(
    question: TextAiAnalysisQuestion,
    chartTypeId: TextAiWidgetChartTypeId,
    kpi?: TextAiKpiConfig
  ): void {
    if (chartTypeId === 'kpi-by-theme') {
      if (!kpi) return;
      const added = { id: `kpi-by-theme-${question.code}-${Date.now()}`, question: question.text, kpiId: kpi.questionId, name: 'Impact on KPI', config: kpi };
      const saved = saveKpiWidgets([added, ...addedKpiWidgets]);
      setCollectionError(saved ? '' : 'Impact on KPI could not be added because browser storage is unavailable.');
      return;
    }
    const dashboardQuestion: TextAiDashboardQuestion = availableQuestions.find(entry=>entry.text===question.text) ?? {
      id: `dashboard-${numericId}-${question.code}-${Date.now()}`,
      text: question.text,
      creditsUsed: 880,
    };
    setAvailableQuestions((prev) => {
      const exists = prev.some((entry) => entry.text === question.text);
      return exists ? prev : [...prev, dashboardQuestion];
    });
    setSelectedQuestion(dashboardQuestion);

    if (
      chartTypeId === 'comparative-chart'
    ) {
      setAddedTopicSegmentWidgets((prev) => [
        createTextAiComparativeChartWidget(question.text),
        ...prev,
      ]);
    }

    if (!['comparative-chart', 'kpi-by-theme', 'subtheme-trend'].includes(chartTypeId)) {
      setAddedWidgets(prev => [{ id: `${chartTypeId}-${Date.now()}`, chartType: chartTypeId, question: question.text }, ...prev]);
    }

    if (chartTypeId === 'subtheme-trend') {
      setAddedSubthemeTrendWidgets((prev) => [
        {
          id: `subtheme-trend-${question.code}-${Date.now()}`,
          question: question.text,
        },
        ...prev,
      ]);
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <TextAiDashboardToolbar
        showCensoredSubthemes={isCensoredSubthemesEnabled(dashboard) && themePreferences.showCensoredSubthemes}
        key={numericId}
        responseFilter={responseFilter}
        onResponseFilterChange={setResponseFilter}
        name={name}
        onNameChange={nextName => {
          if (!textAiDashboardCatalog.save({ ...currentDashboard, name: nextName })) return false;
          setName(nextName);
          return true;
        }}
        onAddWidget={() => setAddWidgetOpen(true)}
        onShare={() => {
          if (sharing.enabled && shareDashboard) setSharing(current => ({ ...current, dashboard: shareDashboard }));
          setShareOpen(true);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenThemeConfiguration={() =>
          router.push(`${textAiPath}/${numericId}/theme-configuration`)
        }
        questions={availableQuestions}
        selectedQuestion={selectedQuestion}
        onQuestionChange={setSelectedQuestion}
        segmentFilters={segmentFilters}
        processedResponseIds={processedResponseIds}
        hasSamplePendingResponses={!languageDemo}
        responseLanguage={responseLanguage.buttonProps}
        onProcessResponses={handleProcessResponses}
      />
      {collectionError&&<p role="alert">{collectionError}</p>}
      <TextAiDashboardCanvas
        syncedCensoredResponses={syncedCensoredResponses}
        censoredSubthemesEnabled={censoredSubthemesEnabled}
        dashboardId={numericId}
        dashboardFilter={responseFilter}
        selectedQuestion={selectedQuestion}
        questionIndex={questionIndex}
        addedWidgets={addedWidgets}
        addedTopicSegmentWidgets={addedTopicSegmentWidgets}
        addedKpiWidgets={addedKpiWidgets}
        onKpiChange={updateKpiWidget}
        addedSubthemeTrendWidgets={addedSubthemeTrendWidgets}
        themePreferences={themePreferences}
        design={design}
        showOriginalResponses={responseLanguage.showOriginalResponses}
        onShareStateChange={setShareCanvas}
        onLanguageAvailabilityChange={responseLanguage.setCanSwitchLanguage}
      />
      {shareOpen && <TextAiShareModal dashboardId={numericId} dashboard={shareDashboard} sharing={sharing}
        onChange={setSharing} onClose={() => setShareOpen(false)} />}
      <TextAiDashboardSettingsModal
        dashboard={currentDashboard}
        design={design}
        onSaveDesign={saveDesign}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />
      <TextAiAddWidgetModal
        open={addWidgetOpen}
        onOpenChange={setAddWidgetOpen}
        sourceType={dashboard?.creationPreferences?.dataSourceType.toLowerCase().includes('dataset') ? 'dataset' : 'survey'}
        questions={availableQuestions.map((question, index) => ({ id: index + 1, code: `Q${index + 1}`, text: question.text, type: 'Text' as const }))}
        onAddWidget={handleAddWidget}
      />
    </div>
  );
}

export default function TextAiDashboardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const numericId = Number(id);
  const mounted = useMounted();
  if (!mounted) return <StandardLoader message="Loading dashboard…" />;
  return <TextAiDashboardDetailContent key={numericId} numericId={numericId} />;
}
