"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { ListItem, ListShell } from "@/components/storefront/primitives";
import { pickText } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { getMockDocumentChecklist, resolveApplicantType } from "@/lib/mock/seller";
import type { MockScenario } from "@/lib/mock/types";
import { SellerScenarioState } from "./SellerScenarioState";

export function SellerDocumentChecklist({
  locale,
  type,
  scenario,
}: {
  locale: Locale;
  type: string | null | undefined;
  scenario: MockScenario;
}) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const result = getMockDocumentChecklist(resolveApplicantType(type), { scenario });

  if (result.scenario === "loading" || result.scenario === "error" || result.scenario === "empty") {
    return <SellerScenarioState scenario={result.scenario} rows={3} />;
  }

  if (!result.data.length) {
    return <SellerScenarioState scenario="empty" rows={3} />;
  }

  return (
    <ListShell>
      {result.data.map((item) => (
        <ListItem key={item.id}>
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium">{pickText(item.label, locale)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{tr(`documents.${item.status}`)}</Badge>
            <Badge variant="outline">{tr("documents.privateBadge")}</Badge>
          </div>
        </ListItem>
      ))}
    </ListShell>
  );
}
