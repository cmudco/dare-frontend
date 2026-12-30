import type { Colors } from './colors'
import { FONT_FAMILY } from './text'

const MOTION = {
  animationDuration: 500,
  animationDurationUpdate: 300,
  animationEasing: 'cubicOut',
  animationEasingUpdate: 'cubicOut',
}

/** What ECharts uses wherever the option says nothing. */
export const chartTheme = (colors: Colors) => {
  const line = { lineStyle: { color: colors.faint } }
  const label = { color: colors.text, fontSize: 12, lineHeight: 16 }
  const quiet = { ...label, color: colors.muted }
  // Without a color, ECharts finds one that can be read on what lies below.
  const onColor = { fontSize: 12, lineHeight: 16 }
  const outline = { borderColor: colors.background, borderWidth: 1 }
  const axis = {
    axisLine: { show: false, onZero: false },
    axisTick: { show: false },
    axisLabel: { ...quiet, hideOverlap: true, textMargin: [0, 6] },
    splitLine: line,
    nameTextStyle: quiet,
  }
  const { c1, c2, c3, c4, c5, muted, mutedBar } = colors
  return {
    ...MOTION,
    darkMode: document.documentElement.dataset.mode === 'dark',
    // With five, the sixth part of a ring has the color of the first beside it.
    color: [c1, c2, c3, c4, c5, muted, mutedBar],
    gradientColor: [colors.faint, colors.strong],
    textStyle: { fontFamily: FONT_FAMILY, color: colors.text },
    categoryAxis: {
      ...axis,
      axisLabel: {
        color: colors.text,
        fontSize: 13,
        lineHeight: 17,
        hideOverlap: true,
        overflow: 'break',
      },
      splitLine: { show: false },
    },
    valueAxis: axis,
    logAxis: axis,
    timeAxis: {
      ...axis,
      axisLabel: {
        ...axis.axisLabel,
        formatter: { day: '{MMM} {d}' },
        rich: { primary: { fontWeight: 400 } },
      },
      splitLine: { show: false },
    },
    axisPointer: {
      z: 1,
      lineStyle: { color: colors.muted, opacity: 0.5, type: 'solid' },
      shadowStyle: { color: colors.faint, opacity: 0.4 },
    },
    radar: {
      axisName: label,
      axisLine: line,
      splitLine: line,
      splitArea: { show: false },
    },
    legend: {
      padding: 0,
      itemGap: 16,
      itemWidth: 8,
      itemHeight: 8,
      icon: 'circle',
      itemStyle: { borderWidth: 0 },
      textStyle: { color: colors.muted, fontSize: 13 },
    },
    visualMap: { textStyle: quiet },
    markLine: {
      symbol: 'none',
      lineStyle: { color: colors.muted, type: 'dashed', width: 1 },
      label: quiet,
    },
    line: {
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { width: 2.5 },
      label,
      endLabel: { ...label, padding: [2, 0], overflow: 'break' },
    },
    bar: { itemStyle: { borderRadius: 3 }, barMaxWidth: 36, label: onColor },
    scatter: {
      symbolSize: 10,
      itemStyle: { ...outline, opacity: 1 },
      label: { ...label, position: 'top' },
      // A name without a place shows once its dot is under the pointer.
      emphasis: { label: { fontSize: label.fontSize } },
    },
    pie: {
      ...MOTION,
      itemStyle: { ...outline, borderWidth: 2 },
      label: { ...label, overflow: 'break' },
      percentPrecision: 1,
      labelLine: { length: 16, length2: 8 },
    },
    sankey: {
      ...MOTION,
      nodeWidth: 12,
      label: { ...label, overflow: 'break' },
      lineStyle: { color: colors.muted, opacity: 0.25 },
    },
    treemap: {
      ...MOTION,
      roam: false,
      nodeClick: false,
      breadcrumb: { show: false },
      itemStyle: { borderColor: colors.background, gapWidth: 2 },
      label: { lineHeight: 17 },
      // Inside, ECharts finds a color that can be read on the box.
      upperLabel: { position: 'insideLeft', formatter: '{b}' },
      emphasis: { upperLabel: { position: 'insideLeft' } },
    },
    boxplot: { itemStyle: { color: colors.background, borderWidth: 1.5 } },
  }
}
