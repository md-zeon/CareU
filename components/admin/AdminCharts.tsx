"use client";

import { useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
  type PieSectorShapeProps,
} from "recharts";
import { CardShell, CardContent, CardHeader } from "@/components/storefront/primitives";
import { pickText } from "@/components/storefront/home/home-utils";
import { formatPrice } from "@/lib/catalog/price";
import type { Locale } from "@/lib/i18n/routing";
import { bdtToPoisha } from "@/lib/money/poisha";
import type { AdminBreakdown, AdminChart, AdminMetricValueKind } from "@/lib/mock/platform-admin";

type ChartRow = { label: string } & Record<string, string | number>;

function numberFormat(locale: Locale, compact: boolean): Intl.NumberFormat {
  const intlLocale = locale === "bn" ? "bn-BD" : "en-BD";
  return new Intl.NumberFormat(intlLocale, {
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0,
  });
}

export function formatChartValue(value: unknown, valueKind: AdminMetricValueKind | undefined, locale: Locale): string {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return String(value ?? "");

  if (valueKind === "currency_bdt" && Number.isInteger(numeric)) {
    return formatPrice(bdtToPoisha(numeric), locale);
  }

  const formatted = numberFormat(locale, false).format(numeric);
  return valueKind === "percent" ? `${formatted}%` : formatted;
}

function formatAxisValue(value: unknown, valueKind: AdminMetricValueKind | undefined, locale: Locale): string {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return String(value ?? "");
  const formatted = numberFormat(locale, true).format(numeric);
  return valueKind === "percent" ? `${formatted}%` : formatted;
}

function AdminSectorShape(props: PieSectorShapeProps) {
  const fill = typeof props.payload?.fill === "string" ? props.payload.fill : "var(--chart-2)";
  return <Sector {...props} fill={fill} />;
}

function ChartFrame({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: ReactNode;
}) {
  const t = useTranslations("Admin");
  return (
    <CardShell className="min-w-0">
      <CardHeader className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-[11px] text-muted-foreground">{t("chart.dataNote")}</span>
      </CardHeader>
      <CardContent className="min-w-0">
        <figure className="m-0 min-w-0 space-y-2" aria-label={title}>
          <div className="min-w-0">{children}</div>
          <figcaption className="sr-only">{note}</figcaption>
        </figure>
      </CardContent>
    </CardShell>
  );
}

function TrendChart({ chart, locale }: { chart: AdminChart; locale: Locale }) {
  const rows = useMemo<ChartRow[]>(() => {
    const [first] = chart.series;
    if (!first) return [];
    return first.points.map((point, index) => {
      const row: ChartRow = { label: point.label };
      chart.series.forEach((series) => {
        row[series.id] = series.points[index]?.value ?? 0;
      });
      return row;
    });
  }, [chart]);

  const title = pickText(chart.title, locale);
  const note = `${title}: ${chart.series
    .map((series) => `${pickText(series.name, locale)} ${formatChartValue(series.points.at(-1)?.value ?? 0, chart.valueKind, locale)}`)
    .join(", ")}`;
  const axisProps = {
    tick: { fontSize: 11 },
    stroke: "var(--muted-foreground)",
  } as const;
  const tooltip = (
    <Tooltip
      formatter={(value) => formatChartValue(value, chart.valueKind, locale)}
      labelFormatter={(label) => String(label)}
      contentStyle={{ fontSize: 12, borderRadius: 8 }}
    />
  );
  const legend = <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />;
  const grid = <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />;
  const xAxis = <XAxis dataKey="label" {...axisProps} />;
  const yAxis = (
    <YAxis
      {...axisProps}
      width={58}
      tickFormatter={(value) => formatAxisValue(value, chart.valueKind, locale)}
    />
  );

  return (
    <ChartFrame title={title} note={note}>
      {chart.kind === "area" ? (
        <AreaChart
          data={rows}
          width="100%"
          height={260}
          responsive
          accessibilityLayer
          role="img"
          aria-label={note}
          margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
        >
          <defs>
            {chart.series.map((series, index) => (
              <linearGradient key={series.id} id={`admin-area-${chart.id}-${index}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={series.color} stopOpacity={0.35} />
                <stop offset="95%" stopColor={series.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          {grid}
          {xAxis}
          {yAxis}
          {tooltip}
          {legend}
          {chart.series.map((series, index) => (
            <Area
              key={series.id}
              type="monotone"
              dataKey={series.id}
              name={pickText(series.name, locale)}
              stroke={series.color}
              strokeWidth={2}
              fill={`url(#admin-area-${chart.id}-${index})`}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      ) : null}

      {chart.kind === "bar" ? (
        <BarChart
          data={rows}
          width="100%"
          height={260}
          responsive
          accessibilityLayer
          role="img"
          aria-label={note}
          margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
        >
          {grid}
          {xAxis}
          {yAxis}
          {tooltip}
          {legend}
          {chart.series.map((series) => (
            <Bar
              key={series.id}
              dataKey={series.id}
              name={pickText(series.name, locale)}
              fill={series.color}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      ) : null}

      {chart.kind === "line" ? (
        <LineChart
          data={rows}
          width="100%"
          height={260}
          responsive
          accessibilityLayer
          role="img"
          aria-label={note}
          margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
        >
          {grid}
          {xAxis}
          {yAxis}
          {tooltip}
          {legend}
          {chart.series.map((series, index) => (
            <Line
              key={series.id}
              type="monotone"
              dataKey={series.id}
              name={pickText(series.name, locale)}
              stroke={series.color}
              strokeWidth={2}
              strokeDasharray={index > 0 ? "5 5" : undefined}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      ) : null}
    </ChartFrame>
  );
}

export function AdminChartCard({ chart, locale }: { chart: AdminChart; locale: Locale }) {
  return <TrendChart chart={chart} locale={locale} />;
}

export function AdminBreakdownCard({ breakdown, locale }: { breakdown: AdminBreakdown; locale: Locale }) {
  const t = useTranslations("Admin");
  const title = pickText(breakdown.title, locale);
  const data = useMemo(
    () =>
      breakdown.slices.map((slice) => ({
        id: slice.id,
        name: pickText(slice.label, locale),
        value: slice.value,
        fill: slice.color,
      })),
    [breakdown, locale],
  );
  const note = `${title}: ${data.map((slice) => `${slice.name} ${slice.value}%`).join(", ")}`;

  return (
    <ChartFrame title={title} note={note}>
      <PieChart
        width="100%"
        height={260}
        responsive
        accessibilityLayer
        role="img"
        aria-label={note}
        margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
      >
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={52}
          outerRadius={78}
          paddingAngle={3}
          shape={AdminSectorShape}
          isAnimationActive={false}
        />
        <Tooltip
          formatter={(value) => formatChartValue(value, "percent", locale)}
          contentStyle={{ fontSize: 12, borderRadius: 8 }}
        />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
      <p className="text-center text-[11px] text-muted-foreground">
        {t("chart.shareLabel")} · {t("chart.valueLabel")}
      </p>
    </ChartFrame>
  );
}
