"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import type { ModerationFlowId, ModerationStatus } from "@/lib/mock/platform-admin/moderation";
import { canAccessModerationFlow } from "@/lib/mock/platform-admin/moderation";
import { useModerationReady, useModerationRoleKey } from "@/lib/store/admin/moderation-hooks";
import { AdminAccessState } from "../AdminStates";

type Translated = (key: string) => string;

export function useModerationT(): Translated {
  const t = useTranslations("Admin");
  return (key) => t(key as Parameters<typeof t>[0]);
}

export function moderationQueueHref(locale: Locale, flow: ModerationFlowId): string {
  return withLocale(locale, `/admin/sellers/${flow}`);
}

export function moderationDetailHref(locale: Locale, flow: ModerationFlowId, id: string): string {
  return withLocale(locale, `/admin/sellers/${flow}/${id}`);
}

export function moderationBackHref(
  locale: Locale,
  flow: ModerationFlowId,
  query: { scenario?: string; status?: string; filter?: string; page?: number | string },
): string {
  const params = new URLSearchParams();
  if (query.scenario && query.scenario !== "default") params.set("scenario", query.scenario);
  if (query.status && query.status !== "all") params.set("status", query.status);
  if (query.filter && query.filter !== "all") params.set("filter", query.filter);
  if (query.page && Number(query.page) > 1) params.set("page", String(query.page));
  const suffix = params.size ? `?${params.toString()}` : "";
  return `${moderationQueueHref(locale, flow)}${suffix}`;
}

const statusTone: Record<ModerationStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
  changes_requested: "secondary",
  active: "default",
  paused: "secondary",
  suspended: "destructive",
  not_trusted: "outline",
  trusted: "default",
  flagged: "destructive",
  removed: "destructive",
};

export function ModerationStatusChip({ status }: { status: ModerationStatus }) {
  const tr = useModerationT();
  return <Badge variant={statusTone[status]}>{tr(`moderation.status.${status}`)}</Badge>;
}

export function ModerationBackLink({
  flow,
  href,
}: {
  flow: ModerationFlowId;
  href: string;
}) {
  const tr = useModerationT();
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-3.5" aria-hidden="true" />
      {tr("moderation.detail.backToQueue")} · {tr(`moderation.flow.${flow}.label`)}
    </Link>
  );
}

export function ModerationFlowGate({
  locale,
  flow,
  children,
}: {
  locale: Locale;
  flow: ModerationFlowId;
  children: React.ReactNode;
}) {
  const ready = useModerationReady();
  const roleKey = useModerationRoleKey();
  const tr = useModerationT();

  if (!ready) {
    return <p role="status" className="text-sm text-muted-foreground">{tr("moderation.queue.loadingTitle")}</p>;
  }

  // Guests and non platform personas are handled by the prototype gate above.
  if (!roleKey) return null;

  if (!canAccessModerationFlow(roleKey, flow)) {
    return <AdminAccessState kind="no-access" locale={locale} />;
  }

  return <>{children}</>;
}
