"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/storefront/primitives";
import { pickText, withLocale } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { getMockShopById } from "@/lib/mock/shops";
import { prototypePersonaOptions } from "@/lib/prototype/config";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId, useSellerShopStore } from "@/lib/store/seller/shop-hooks";
import { sellerShopAccessForPersona } from "@/lib/store/seller/shop-types";

export function SellerShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const pathname = usePathname();
  const personaId = useSellerPersonaId();
  const shopId = useSellerShopId();
  const storedStatus = useSellerShopStore((state) => state.status);
  const access = sellerShopAccessForPersona(personaId);
  const isOwner = access === "owner";
  const isCareU = access === "first_party";
  const persona = prototypePersonaOptions.find((option) => option.mockPersonaId === personaId);
  const isDocumentsPath = pathname.includes("/documents");
  const shopResult = shopId ? getMockShopById(shopId) : null;
  const shop = shopResult && (shopResult.scenario === "default" || shopResult.scenario === "success")
    ? shopResult.data
    : null;
  const status = storedStatus ?? shop?.status ?? null;
  const roleLabelKey = isOwner ? "roles.owner" : isCareU ? "roles.firstParty" : "roles.catalogue";
  const statusLabelKey = status ? `shopStatus.statusLabels.${status}` : null;

  const links = [
    { key: "nav.entry", href: "/seller", exact: true },
    ...(isOwner
      ? [
          { key: "nav.apply", href: "/seller/apply", exact: false },
          { key: "nav.status", href: "/seller/status", exact: false },
          { key: "nav.setup", href: "/seller/setup", exact: false },
        ]
      : []),
    { key: "nav.dashboard", href: "/seller/dashboard", exact: false },
    { key: "nav.listings", href: "/seller/listings", exact: false },
    { key: "nav.orders", href: "/seller/orders", exact: false },
    ...(isCareU
      ? []
      : [
          { key: "nav.earnings", href: "/seller/earnings", exact: false },
          { key: "nav.payouts", href: "/seller/payouts", exact: false },
        ]),
    { key: "nav.cod", href: "/seller/cod", exact: false },
    { key: "nav.supportCases", href: "/seller/support/cases", exact: false },
    { key: "nav.inventory", href: "/seller/inventory", exact: false },
    { key: "nav.profile", href: "/seller/profile", exact: false },
    { key: "nav.staff", href: "/seller/staff", exact: false },
    { key: "nav.shopStatus", href: "/seller/shop-status", exact: false },
  ];

  return (
    <PageContainer as="main" className="space-y-6 py-8 sm:py-12">
      <header className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{tr("badge")}</Badge>
            {isCareU ? <Badge variant="outline">{tr("firstPartyBadge")}</Badge> : null}
            {access ? <Badge variant="outline">{tr(roleLabelKey)}</Badge> : null}
            {shop ? (
              <Badge variant="outline">
                {tr("shopScope")}: {pickText(shop.name, locale)}
              </Badge>
            ) : null}
            {statusLabelKey ? <Badge variant="outline">{tr(statusLabelKey)}</Badge> : null}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{tr("workspaceTitle")}</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {tr("workspaceIntro")}
          </p>
        </div>
        {persona ? (
          <div className="rounded-xl bg-muted px-3 py-2 text-sm">
            <span className="text-muted-foreground">{tr("viewingAs")}: </span>
            <span className="font-medium">{pickText(persona.label, locale)}</span>
          </div>
        ) : null}
      </header>

      <nav aria-label={tr("workspaceTitle")} className="flex flex-wrap gap-2">
        {links.map((link) => {
          const href = withLocale(locale, link.href);
          const active =
            link.key === "nav.status" ? pathname.startsWith(href) || isDocumentsPath : link.exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={link.key}
              href={href}
              aria-current={active ? "page" : undefined}
              className={buttonVariants({ variant: active ? "default" : "outline", size: "sm" })}
            >
              {tr(link.key)}
            </Link>
          );
        })}
      </nav>

      {isCareU ? (
        <div className="rounded-2xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground" role="note">
          {tr("firstPartyNote")}
        </div>
      ) : null}

      <p className="text-sm text-muted-foreground">{tr("prototypeNote")}</p>

      {children}
    </PageContainer>
  );
}

export function SellerPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{eyebrow}</p>
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
        {description ? <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
