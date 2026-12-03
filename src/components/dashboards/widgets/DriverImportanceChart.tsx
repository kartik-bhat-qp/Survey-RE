'use client';

import { useLayoutEffect, useRef, useMemo } from 'react';
import * as am5 from '@amcharts/amcharts5';
import * as am5xy from '@amcharts/amcharts5/xy';
import { addAmChartLicense, applyBiTheme } from '@/components/charts/amcharts/theme';
import type { AmChartTypography } from '@/components/charts/amcharts/theme';
import styles from './DriverAnalysisWidget.module.css';

export interface DriverChartPoint {
  id: string;
  name: string;
  rank: number;
  x: number;
  importance: number | null;
  description: string;
  outline?: string;
}

interface DriverChartQuadrant {
  label: string;
  higherAssociation: boolean;
  higherRating: boolean;
  fill: string;
  outline?: string;
}

export function getDriverChartQuadrants(customSentiment?: readonly string[]): DriverChartQuadrant[] {
  const tint = (color: string | undefined, fallback: string) => color
    ? am5.Color.interpolate(0.12, am5.color('#f7f9fb'), am5.color(color)).toCSSHex()
    : fallback;
  return [
    {
      label: 'Higher association · lower rating', higherAssociation: true, higherRating: false,
      fill: tint(customSentiment?.[1], '#fee2e1'), outline: customSentiment?.[1] ?? '#b73548',
    },
    {
      label: 'Higher association · higher rating', higherAssociation: true, higherRating: true,
      fill: tint(customSentiment?.at(-1), '#dcfce7'),
    },
    { label: 'Lower association · lower rating', higherAssociation: false, higherRating: false, fill: '#f3f4f7' },
    { label: 'Lower association · higher rating', higherAssociation: false, higherRating: true, fill: '#dbeafe' },
  ];
}

export function DriverImportanceChart({ points, quadrants, cutoff, yMax, active, onActive, typography }: {
  points: DriverChartPoint[];
  quadrants: DriverChartQuadrant[];
  cutoff: number;
  yMax: number;
  active: string | null;
  onActive: (id: string | null) => void;
  typography?: AmChartTypography;
}) {
  const pointKey = JSON.stringify(points);
  // Point identities can change when the sibling table is hovered. Reuse the same chart data.
  const chartPoints = useMemo<DriverChartPoint[]>(() => JSON.parse(pointKey), [pointKey]);
  const container = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, am5.Circle>());
  // Hover changes highlight sprites without rebuilding the chart/model.
  const callbacks = useRef(onActive);
  useLayoutEffect(() => { callbacks.current = onActive; }, [onActive]);
  useLayoutEffect(() => {
    if (!container.current) return;
    addAmChartLicense();
    const chartMarkers = markers.current;
    const root = am5.Root.new(container.current);
    applyBiTheme(root, {
      fontFamily: typography?.fontFamily ?? 'Fira Sans', fontSize: Math.max(12, typography?.fontSize ?? 13),
      fontWeight: typography?.fontWeight ?? '400', fontStyle: typography?.fontStyle ?? 'normal',
    });
    const chart = root.container.children.push(am5xy.XYChart.new(root, {
      panX: false, panY: false, wheelX: 'none', wheelY: 'none',
      paddingTop: 12, paddingRight: 14, paddingBottom: 0, paddingLeft: 0,
    }));
    const xRenderer = am5xy.AxisRendererX.new(root, { minGridDistance: 90 });
    const yRenderer = am5xy.AxisRendererY.new(root, { minGridDistance: 65 });
    const xAxis = chart.xAxes.push(am5xy.ValueAxis.new(root, {
      min: 0, max: 100, strictMinMax: true, maxPrecision: 0, renderer: xRenderer,
    }));
    const yAxis = chart.yAxes.push(am5xy.ValueAxis.new(root, {
      min: 0, max: yMax, strictMinMax: true, maxPrecision: 2, numberFormat: "0.0", renderer: yRenderer,
    }));
    xRenderer.grid.template.setAll({ stroke: am5.color('#cbd6df'), strokeOpacity: 0.3 });
    yRenderer.grid.template.setAll({ stroke: am5.color('#cbd6df'), strokeOpacity: 0.3 });
    const upperHeight = am5.percent((1 - cutoff / yMax) * 100);
    const lowerHeight = am5.percent(cutoff / yMax * 100);
    for (const quadrant of quadrants) {
      chart.plotContainer.children.unshift(am5.Rectangle.new(root, {
        isMeasured: false, x: quadrant.higherRating ? am5.p50 : 0, width: am5.p50,
        y: quadrant.higherAssociation ? 0 : upperHeight, height: quadrant.higherAssociation ? upperHeight : lowerHeight,
        fill: am5.color(quadrant.fill), fillOpacity: 1,
      }));
    }
    const xRange = xAxis.createAxisRange(xAxis.makeDataItem({ value: 50 }));
    const yRange = yAxis.createAxisRange(yAxis.makeDataItem({ value: cutoff }));
    for (const range of [xRange, yRange]) range.get('grid')?.setAll({
      visible: true, stroke: am5.color('#73879b'), strokeOpacity: 0.8, strokeDasharray: [4, 3],
    });
    const series = chart.series.push(am5xy.LineSeries.new(root, {
      xAxis, yAxis, valueXField: 'x', valueYField: 'importance', maskBullets: false,
    }));
    series.strokes.template.set('visible', false);
    series.bullets.push((_root, _series, dataItem) => {
      const point = dataItem.dataContext as DriverChartPoint;
      const tooltip = am5.Tooltip.new(root, { getFillFromSprite: false, labelText: point.description });
      tooltip.get('background')?.setAll({ fill: am5.color('#17365e'), fillOpacity: 1 });
      tooltip.label.setAll({ fill: am5.color('#ffffff'), maxWidth: 300, oversizedBehavior: 'wrap', fontSize: 13 });
      const circle = am5.Circle.new(root, {
        radius: 7, fill: am5.color('#17365e'), stroke: am5.color(point.outline ?? '#ffffff'), strokeWidth: 2,
        tooltipText: point.description, tooltip, focusable: true, role: 'button',
        ariaLabel: point.description, hoverOnFocus: true, cursorOverStyle: 'pointer',
      });
      circle.states.create('hover', { radius: 10, strokeWidth: 3 });
      circle.events.on('pointerover', () => callbacks.current(point.id));
      circle.events.on('pointerout', () => callbacks.current(null));
      circle.events.on('focus', () => callbacks.current(point.id));
      circle.events.on('blur', () => callbacks.current(null));
      chartMarkers.set(point.id, circle);
      return am5.Bullet.new(root, { sprite: circle });
    });
    series.data.setAll(chartPoints.filter(point => point.importance !== null));
    const observer = new ResizeObserver(() => root.resize());
    observer.observe(container.current);
    return () => { observer.disconnect(); chartMarkers.clear(); root.dispose(); };
  }, [chartPoints, quadrants, cutoff, yMax, typography]);
  useLayoutEffect(() => {
    markers.current.forEach((marker, id) => marker.states.apply(id === active ? 'hover' : 'default'));
  }, [active]);
  return <div ref={container} className={styles.amChart} aria-label="Driver importance versus mean rating. Full values are available in the ranked drivers table." />;
}
