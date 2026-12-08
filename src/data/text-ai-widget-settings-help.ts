import type { TextAiSettingsKind } from "./text-ai-widget-settings";

const comparisonHelp = [
  "Set values, precision, ordering and visible categories. Show response base identifies the denominator for each column. Each percentage keeps its original Overall or slicer base, even when themes overlap.",
  "Freeze first column keeps row labels visible. Freeze Overall also needs a visible Overall column. Turning either prerequisite off clears Freeze Overall.",
  "Select eligible slicers to use the existing statistical annotations. Open a count to see its supporting responses.",
];

export const TEXT_AI_WIDGET_SETTINGS_HELP: Record<TextAiSettingsKind, {
  name: string;
  behavior: readonly string[];
}> = {
  gauge: {
    name: "Gauge",
    behavior: [
      "Choose Count, Percentage or Both and set decimal precision. Show base identifies the denominator. Labels and legend can be toggled independently.",
      "All six sentiment categories retain their proportions and color identities. These settings leave sentiment scores and assignments unchanged.",
    ],
  },
  "theme-stacked-bar": {
    name: "Theme stacked bar",
    behavior: [
      "Choose horizontal or vertical, set order and precision, and show or hide labels, legend and zero-volume themes.",
      "Use All, Top 3/5/10/15/20 or Selected. Display limits apply after filtering. Visible themes retain their original base, sentiment mix and drill-down.",
    ],
  },
  "subtheme-stacked-bar": {
    name: "Sub-theme stacked bar",
    behavior: [
      "Use the stacked-bar settings for order, orientation, precision, category display, zero-volume categories, labels and legend.",
      "Pick parents and sub-themes and set the limit within each parent. Leave an optional parent or sub-theme selection empty to include all. Use Expand themes by default to set the opening view.",
      "Sub-themes stay grouped under their parents and retain their sentiment mix and response drill-down.",
    ],
  },
  "trend-line": {
    name: "Trend line",
    behavior: [
      "Group average sentiment by collected date using Weekly, Monthly, Quarterly or Yearly intervals. Periods without observations leave gaps.",
      "Choose precision, base, axis titles, data labels, legend and tooltip style. A custom axis range requires a maximum greater than its minimum.",
    ],
  },
  "comparative-chart": {
    name: "Comparative chart",
    behavior: [...comparisonHelp, "Choose whether to expand child rows by default. Expanding a theme preserves its position, base and sub-theme hierarchy."],
  },
  "subtheme-comparative-chart": {
    name: "Sub-theme comparative chart",
    behavior: [...comparisonHelp, "Select sub-themes directly. Show parent labels or group by parent to distinguish sub-themes with matching names."],
  },
  "text-viewer": {
    name: "Text Viewer",
    behavior: [
      "Responses stays first. Show, hide or reorder Themes, Sub-themes, Insights, Tags and Collected on.",
      "Choose newest or oldest first, 10/25/50/100 rows per page, wrapping and sentiment highlighting. Search and response drill-down remain available.",
    ],
  },
  "bubble-chart": {
    name: "Bubble chart",
    behavior: [
      "Choose themes or sub-themes, parent or individual categories, order, Top N or Selected, and minimum mentions. Configure names, values, legend and categorical colors.",
      "Bubble area represents mentions. Hiding categories preserves visible counts and their size relationship. Drill into a theme and use Back to return to the previous view.",
    ],
  },
  "text-summary": {
    name: "Text Summary",
    behavior: [
      "Choose from available Thematic or Thematic & Sentiment content. Use compact or expanded presentation and choose which generated sections to show.",
      "Caveats and source context stay visible. When a summary for an active filter is unavailable, show an unavailable state. These controls use existing generated content without recoding, regenerating or using credits.",
    ],
  },
  "kpi-by-theme": {
    name: "Impact on KPI",
    behavior: [
      "Use the existing KPI variable, metric types, answer mapping, exclusions and precision. A valid edit recalculates the KPI with the same analyzed text source and leaves excluded answers outside its base.",
      "Choose the number of visible themes, default sub-theme expansion and Overall visibility. These controls preserve sorting, response drill-down and the existing impact calculation.",
      "Reset restores display, filters and design to their defaults and keeps the current KPI configuration.",
    ],
  },
};
