"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CardContent, CardHeader, CardShell } from "@/components/storefront/primitives";
import { withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";

export function SellerFirstPartyNotice({ locale, title, body }: { locale: Locale; title?: string; body?: string }) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  return (
    <CardShell className="border-primary/30 bg-primary/5">
      <CardHeader className="space-y-2">
        <Badge variant="outline">{tr("firstPartyBadge")}</Badge>
        <h2 className="text-xl font-semibold tracking-tight">{title ?? tr("firstPartyNote")}</h2>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-relaxed text-muted-foreground">{body ?? tr("firstPartyNote")}</p>
        <Link href={withLocale(locale, "/seller/setup")} className={buttonVariants({ size: "sm" })}>
          {tr("nav.setup")}
        </Link>
      </CardContent>
    </CardShell>
  );
}
