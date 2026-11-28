"use client";

import Link from "next/link";
import { ArrowUpRight, ClipboardCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardShell, CardContent, ResponsiveGrid, Stack } from "@/components/storefront/primitives";
import type { Locale } from "@/lib/i18n/routing";
import {
  getModerationPersonaScope,
  MODERATION_FLOW_IDS,
} from "@/lib/mock/platform-admin/moderation";
import { useModerationReady, useModerationRoleKey } from "@/lib/store/admin/moderation-hooks";
import { AdminAccessState } from "../AdminStates";
import { moderationQueueHref, useModerationT } from "./moderation-ui";

export function ModerationHubView({ locale }: { locale: Locale }) {
  const tr = useModerationT();
  const ready = useModerationReady();
  const roleKey = useModerationRoleKey();
  const scope = getModerationPersonaScope(roleKey);

  if (!ready) return null;
  if (!roleKey) return null;
  if (!scope || scope.visibleFlowIds.length === 0) {
    return <AdminAccessState kind="no-access" locale={locale} />;
  }

  return (
    <Stack className="gap-6">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {tr("moderation.hub.eyebrow")}
          </p>
          {scope.readOnly ? <Badge variant="outline">{tr("moderation.queue.readOnly")}</Badge> : null}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("moderation.hub.title")}</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{tr("moderation.hub.intro")}</p>
        <p className="text-xs text-muted-foreground">{tr("moderation.hub.reviewNote")}</p>
      </header>

      <ResponsiveGrid>
        {MODERATION_FLOW_IDS.filter((flow) => scope.visibleFlowIds.includes(flow)).map((flow) => (
          <CardShell key={flow} className="h-full">
            <CardContent className="flex h-full flex-col items-start gap-4">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary" aria-hidden="true">
                <ClipboardCheck className="size-5" />
              </div>
              <div className="space-y-2">
                <h2 className="text-base font-semibold">{tr(`moderation.flow.${flow}.label`)}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{tr(`moderation.flow.${flow}.description`)}</p>
              </div>
              <Link
                href={moderationQueueHref(locale, flow)}
                className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-auto gap-1`}
              >
                {tr("moderation.hub.openQueue")}
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </CardShell>
        ))}
      </ResponsiveGrid>
    </Stack>
  );
}
