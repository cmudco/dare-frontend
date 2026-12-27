import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import type { ViewerProps } from './types'

interface ChartConfig {
  chart_type?: 'bar' | 'line' | 'pie' | 'area'
  type?: 'bar' | 'line' | 'pie' | 'area' // Alternative key name
  title?: string
  data: ChartDataPoint[]
  dataKeys: string[]
  xAxisKey: string
  colors?: string[]
  xAxisLabel?: string
  yAxisLabel?: string
}

interface ChartDataPoint {
  label?: string
  value?: number
  color?: string
  [key: string]: string | number | undefined
}

const DEFAULT_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

const ChartRenderer = ({ artifact }: ViewerProps) => {
  const chartConfig = useMemo(
    () => JSON.parse(artifact.content) as ChartConfig,
    [artifact.content]
  )

  if (!chartConfig.data || !chartConfig.dataKeys || !chartConfig.xAxisKey) {
    return (
      <div className='flex h-full items-center justify-center p-8'>
        <div className='rounded-lg bg-destructive/10 p-4'>
          <p className='text-destructive'>
            Failed to render chart: Invalid configuration
          </p>
        </div>
      </div>
    )
  }

  const {
    chart_type,
    type,
    title,
    data,
    dataKeys,
    xAxisKey,
    colors,
    xAxisLabel,
    yAxisLabel,
  } = chartConfig

  const chartType = chart_type || type || 'bar'
  const chartColors = colors || DEFAULT_COLORS

  const renderChart = () => {
    switch (chartType) {
      case 'bar':
        return (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray='3 3' />
            <XAxis
              dataKey={xAxisKey}
              label={
                xAxisLabel
                  ? { value: xAxisLabel, position: 'insideBottom', offset: -5 }
                  : undefined
              }
            />
            <YAxis
              label={
                yAxisLabel
                  ? { value: yAxisLabel, angle: -90, position: 'insideLeft' }
                  : undefined
              }
            />
            <Tooltip />
            <Legend />
            {dataKeys.map((key, index) => {
              // Check if any data points have individual colors
              const hasIndividualColors = data.some(
                (item) => typeof item.color === 'string'
              )
              const defaultColor = chartColors[index % chartColors.length]

              return (
                <Bar key={key} dataKey={key} fill={defaultColor} name={key}>
                  {hasIndividualColors &&
                    data.map((entry, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={(entry.color as string) || defaultColor}
                      />
                    ))}
                </Bar>
              )
            })}
          </BarChart>
        )

      case 'line':
        return (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray='3 3' />
            <XAxis
              dataKey={xAxisKey}
              label={
                xAxisLabel
                  ? { value: xAxisLabel, position: 'insideBottom', offset: -5 }
                  : undefined
              }
            />
            <YAxis
              label={
                yAxisLabel
                  ? { value: yAxisLabel, angle: -90, position: 'insideLeft' }
                  : undefined
              }
            />
            <Tooltip />
            <Legend />
            {dataKeys.map((key, index) => {
              // For line charts, use first data point's color if available, else default
              const lineColor =
                (data[0]?.color as string) ||
                chartColors[index % chartColors.length]
              return (
                <Line
                  key={key}
                  type='monotone'
                  dataKey={key}
                  stroke={lineColor}
                  strokeWidth={2}
                  name={key}
                />
              )
            })}
          </LineChart>
        )

      case 'pie': {
        const pieDataKey = dataKeys[0]
        return (
          <PieChart>
            <Pie
              data={data}
              cx='50%'
              cy='50%'
              labelLine={false}
              label={({ name, percent }) =>
                `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
              }
              outerRadius={120}
              dataKey={pieDataKey}
              nameKey={xAxisKey}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={
                    (entry.color as string) ||
                    chartColors[index % chartColors.length]
                  }
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        )
      }

      case 'area':
        return (
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray='3 3' />
            <XAxis
              dataKey={xAxisKey}
              label={
                xAxisLabel
                  ? { value: xAxisLabel, position: 'insideBottom', offset: -5 }
                  : undefined
              }
            />
            <YAxis
              label={
                yAxisLabel
                  ? { value: yAxisLabel, angle: -90, position: 'insideLeft' }
                  : undefined
              }
            />
            <Tooltip />
            <Legend />
            {dataKeys.map((key, index) => {
              // For area charts, use first data point's color if available, else default
              const areaColor =
                (data[0]?.color as string) ||
                chartColors[index % chartColors.length]
              return (
                <Area
                  key={key}
                  type='monotone'
                  dataKey={key}
                  stroke={areaColor}
                  fill={areaColor}
                  fillOpacity={0.6}
                  name={key}
                />
              )
            })}
          </AreaChart>
        )

      default:
        return (
          <div className='flex h-full items-center justify-center text-muted-foreground'>
            Unknown chart type: {chartType}
          </div>
        )
    }
  }

  return (
    <div className='flex h-full min-w-0 flex-col p-4'>
      {title && (
        <h3 className='mb-4 text-center text-lg font-semibold text-foreground'>
          {title}
        </h3>
      )}
      <div className='min-h-0 min-w-0 flex-1'>
        <ResponsiveContainer width='100%' height='100%'>
          {renderChart()}
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default ChartRenderer
