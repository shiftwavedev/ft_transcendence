import type { ModeSplit, TimeSeriesPoint } from '@ft-transcendence/shared-types';
import type { ApexOptions } from 'apexcharts';
import Chart from 'react-apexcharts';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useTheme } from '../../hooks/useTheme';

// Palette colors (match CSS variables)
const ACCENT_VIOLET = '#B389F7';
const ACCENT_AMBER = '#fbbf24';
const MUTED_GOLD = '#CAC572';
const MUTED_WARM = '#a09070';

const PIE_COLORS = [ACCENT_VIOLET, ACCENT_AMBER, MUTED_GOLD, MUTED_WARM];

interface AreaChartProps {
  data: TimeSeriesPoint[];
  color?: string;
  seriesName?: string;
}

export function AreaChart({ data, color = ACCENT_VIOLET, seriesName = 'Series' }: AreaChartProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateWidth = () => {
      const nextWidth = Math.round(element.getBoundingClientRect().width);
      setContainerWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateWidth);
      return () => window.removeEventListener('resize', updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const viewportWidth = Math.max(containerWidth, 320);
  const isMobile = viewportWidth < 640;
  const isNarrowMobile = viewportWidth < 420;
  const chartHeight = isMobile ? 170 : 190;

  const categories = useMemo(() => data.map((point) => point.date.slice(5)), [data]);
  const seriesData = useMemo(() => data.map((point) => point.count), [data]);
  const tickCapacity = Math.max(2, Math.floor((viewportWidth - 24) / (isMobile ? 72 : 90)));
  const tickAmount = Math.min(Math.max(categories.length - 1, 1), tickCapacity);

  const axisColor = isDark ? '#fdf6e3' : '#2a1f3d';
  const gridColor = isDark ? '#2a2445' : '#e8e0f0';

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: 'area',
        height: chartHeight,
        maxWidth: '100%',
        fontFamily: 'Inter, sans-serif',
        toolbar: { show: false },
        dropShadow: { enabled: false },
        redrawOnParentResize: true,
        redrawOnWindowResize: true,
        parentHeightOffset: 0,
        background: 'transparent',
      },
      tooltip: {
        enabled: true,
        x: { show: true },
        theme: isDark ? 'dark' : 'light',
      },
      fill: {
        type: 'gradient',
        gradient: {
          opacityFrom: 0.35,
          opacityTo: 0,
          shade: 'dark',
          gradientToColors: [color],
        },
      },
      dataLabels: { enabled: false },
      stroke: {
        width: isMobile ? 3 : 4,
        curve: 'smooth',
      },
      grid: {
        show: true,
        borderColor: gridColor,
        strokeDashArray: 4,
        padding: {
          left: isNarrowMobile ? 0 : 4,
          right: 2,
          top: -6,
          bottom: 0,
        },
      },
      colors: [color],
      markers: {
        size: 0,
        hover: { sizeOffset: 4 },
      },
      xaxis: {
        categories,
        labels: {
          show: true,
          rotate: 0,
          hideOverlappingLabels: true,
          style: {
            fontSize: isNarrowMobile ? '9px' : '10px',
            colors: axisColor,
          },
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
        tickAmount,
      },
      yaxis: {
        labels: {
          show: !isNarrowMobile,
          style: {
            fontSize: '10px',
            colors: axisColor,
          },
        },
        min: 0,
      },
      responsive: [],
    }),
    [axisColor, categories, chartHeight, color, gridColor, isMobile, isNarrowMobile, tickAmount]
  );

  const series = useMemo(
    () => [
      {
        name: seriesName,
        data: seriesData,
      },
    ],
    [seriesData, seriesName]
  );

  return (
    <div ref={containerRef} className="w-full min-w-0">
      <div className="h-42.5 w-full sm:h-47.5">
        <Chart options={options} series={series} type="area" height="100%" width="100%" />
      </div>
    </div>
  );
}

interface ModePieChartProps {
  data: ModeSplit[];
}

export function ModePieChart({ data }: ModePieChartProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const series = useMemo(() => data.map((entry) => entry.count), [data]);
  const labels = useMemo(() => data.map((entry) => entry.mode), [data]);
  const total = data.reduce((sum, entry) => sum + entry.count, 0) || 1;
  const colors = useMemo(
    () => labels.map((_, index) => PIE_COLORS[index % PIE_COLORS.length]),
    [labels]
  );
  const strokeColor = isDark ? '#0f0d1a' : '#f5f3ff';
  const legendColor = isDark ? '#fdf6e3' : '#2a1f3d';

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: 'pie',
        width: '100%',
        height: 320,
        fontFamily: 'Inter, sans-serif',
        toolbar: { show: false },
        background: 'transparent',
      },
      labels,
      colors,
      stroke: {
        colors: [strokeColor],
        width: 2,
        lineCap: 'butt',
      },
      plotOptions: {
        pie: {
          expandOnClick: false,
          dataLabels: {
            offset: -18,
          },
        },
      },
      dataLabels: {
        enabled: true,
        formatter: (value: number) => `${Math.round(value)}%`,
        style: {
          fontFamily: 'Inter, sans-serif',
          fontSize: '11px',
          fontWeight: 600,
        },
        dropShadow: { enabled: false },
      },
      legend: {
        position: 'bottom',
        fontFamily: 'Inter, sans-serif',
        fontSize: '12px',
        labels: { colors: legendColor },
        itemMargin: {
          horizontal: 8,
          vertical: 4,
        },
      },
      tooltip: {
        y: {
          formatter: (value: number) => `${value} games`,
        },
      },
      responsive: [
        {
          breakpoint: 640,
          options: {
            chart: {
              height: 260,
            },
            dataLabels: {
              style: {
                fontSize: '10px',
              },
            },
            legend: {
              fontSize: '11px',
            },
          },
        },
      ],
    }),
    [colors, isDark, labels, legendColor, strokeColor]
  );

  return (
    <div className="w-full min-w-0">
      <div className="mb-3 flex items-center justify-between border-b border-game-border pb-3">
        <span className="text-sm text-game-secondary">Total games by mode</span>
        <span className="text-sm font-semibold text-game-primary">{total}</span>
      </div>
      <div className="h-65 w-full sm:h-80">
        <Chart options={options} series={series} type="pie" height="100%" width="100%" />
      </div>
    </div>
  );
}
