import type { LocalizedText } from "@/lib/mock/types";

export type AdminPlatformRole =
  | "platform_admin"
  | "catalogue_pricing"
  | "inventory_procurement"
  | "delivery_operations"
  | "customer_support"
  | "finance_settlements";

export type AdminAreaGroup = "overview" | "operations" | "governance";

export type AdminAreaStatus = "available" | "placeholder";

export type AdminArea = {
  id: string;
  slug: string;
  label: LocalizedText;
  description: LocalizedText;
  iconKey: string;
  href: string;
  group: AdminAreaGroup;
  sortOrder: number;
  status: AdminAreaStatus;
  allowedPersonaRoles: AdminPlatformRole[];
};

export type AdminSummaryCard = {
  id: string;
  label: LocalizedText;
  value: string;
  detail?: LocalizedText;
  tone?: AdminTone;
};

export type AdminPlaceholderAction = {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  tone?: AdminTone;
};

export type AdminAreaEmphasis = "none" | "support" | "finance";

export type AdminAreaLanding = {
  id: string;
  areaId: string;
  headline: LocalizedText;
  summary: LocalizedText;
  summaryCards: AdminSummaryCard[];
  placeholderActions: AdminPlaceholderAction[];
  emphasis: AdminAreaEmphasis;
};

export type AdminTone = "default" | "success" | "warning" | "danger";

export type AdminMetricValueKind = "count" | "currency_bdt" | "percent" | "text";

export type AdminTrendTone = "up" | "down" | "neutral";

export type AdminMetricCard = {
  id: string;
  label: LocalizedText;
  value: string | number;
  valueKind: AdminMetricValueKind;
  trendLabel?: LocalizedText;
  trendTone?: AdminTrendTone;
  tone?: AdminTone;
  href?: string;
  areaId?: string;
  group: "operations" | "sales" | "risk";
};

export type AdminChartKind = "line" | "bar" | "area" | "donut";

export type AdminChartPoint = {
  label: string;
  value: number;
};

export type AdminChartSeries = {
  id: string;
  name: LocalizedText;
  points: AdminChartPoint[];
  color: string;
};

export type AdminChart = {
  id: string;
  title: LocalizedText;
  kind: Exclude<AdminChartKind, "donut">;
  series: AdminChartSeries[];
  valueKind?: AdminMetricValueKind;
  areaId?: string;
};

export type AdminBreakdownSlice = {
  id: string;
  label: LocalizedText;
  value: number;
  color: string;
};

export type AdminBreakdown = {
  id: string;
  title: LocalizedText;
  kind: "donut";
  slices: AdminBreakdownSlice[];
  areaId?: string;
};

export type AdminActivityTableKind =
  | "recent_orders"
  | "seller_applications"
  | "payouts"
  | "support_cases";

export type AdminActivityRow = {
  id: string;
  tableKind: AdminActivityTableKind;
  primaryLabel: LocalizedText;
  secondaryLabel?: LocalizedText;
  statusLabel: LocalizedText;
  statusTone?: AdminTone;
  /** Integer BDT, never a float. Formatted through the shared money helpers. */
  amountBdt?: number;
  dateLabel?: LocalizedText;
  href: string;
  areaId?: string;
};

export type AdminOverviewTable = {
  id: string;
  title: LocalizedText;
  tableKind: AdminActivityTableKind;
  rows: AdminActivityRow[];
  areaId?: string;
};

export type AdminAlertSeverity = "info" | "warning" | "critical";

export type AdminAlert = {
  id: string;
  severity: AdminAlertSeverity;
  title: LocalizedText;
  description: LocalizedText;
  createdAtLabel: LocalizedText;
  areaId?: string;
  href: string;
  relatedEntityLabel?: LocalizedText;
  reviewState: "new" | "seen";
};

export type AdminPersonaScope = {
  roleKey: AdminPlatformRole;
  label: LocalizedText;
  visibleAreaIds: string[];
  restrictedAreaIds: string[];
  overviewNote?: LocalizedText;
};

export type AdminOverviewData = {
  metricCards: AdminMetricCard[];
  charts: AdminChart[];
  breakdowns: AdminBreakdown[];
  tables: AdminOverviewTable[];
  alerts: AdminAlert[];
};

export type AdminAccessibleArea = AdminArea & {
  visible: boolean;
};
