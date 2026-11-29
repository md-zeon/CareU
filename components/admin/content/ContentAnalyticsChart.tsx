"use client";

/** Recharts stays in this lazily imported file so the analytics area is the only chart bundle. */

import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Locale } from "@/lib/i18n/routing";
import type { AnalyticsSeries } from "@/lib/mock/platform-admin/content";
import { contentMoney, contentText } from "./content-i18n";

type ChartRow = { label: string } & Record<string, string | number>;

function finiteNumber(value: unknown): number | null {
  const numeric = typeof value === "number" ? value : Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

export function ContentAnalyticsChart({
  series,
  locale,
  ariaLabel,
}: {
  series: readonly AnalyticsSeries[];
  locale: Locale;
  ariaLabel: string;
}) {
  const rows = useMemo<ChartRow[]>(() => {
    const [first] = series;
    if (!first) return [];
    return first.points.map((point, index) => {
      const row: ChartRow = { label: point.label };
      series.forEach((item) => {
        row[item.id] = item.points[index]?.value ?? 0;
      });
      return row;
    });
  }, [series]);

  const intlLocale = locale === "bn" ? "bn-BD" : "en-BD";
  const compact = new Intl.NumberFormat(intlLocale, {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const formatMoney = (value: unknown): string => {
    const numeric = finiteNumber(value);
    return numeric === null ? "" : contentMoney(String(numeric), locale);
  };
  const axisProps = {
    tick: { fontSize: 11 },
    stroke: "var(--muted-foreground)",
  } as const;

  return (
    <figure className="m-0 min-w-0 space-y-2" aria-label={ariaLabel}>
      <div className="min-w-0">
        <LineChart
          data={rows}
          width="100%"
          height={260}
          responsive
          accessibilityLayer
          role="img"
          aria-label={ariaLabel}
          margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
        >
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis
            {...axisProps}
            width={58}
            tickFormatter={(value) => compact.format(Number(value))}
          />
          <Tooltip
            formatter={(value) => formatMoney(value)}
            labelFormatter={(label) => String(label)}
            contentStyle={{ fontSize: 12, borderRadius: 8 }}
          />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          {series.map((item, index) => (
            <Line
              key={item.id}
              type="monotone"
              dataKey={item.id}
              name={contentText(item.label, locale)}
              stroke={index === 0 ? "var(--chart-1)" : "var(--chart-2)"}
              strokeWidth={2}
              strokeDasharray={index > 0 ? "5 5" : undefined}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </div>
      <figcaption className="sr-only">{ariaLabel}</figcaption>
    </figure>
  );
}
