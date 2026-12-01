"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { PageContainer } from "@/components/storefront/primitives";
import { pickText } from "@/components/storefront/home/home-utils";
import type { Locale } from "@/lib/i18n/routing";
import { getMockShopById } from "@/lib/mock/shops";
import { prototypePersonaOptions } from "@/lib/prototype/config";
import { workspaceBreadcrumbItems } from "@/lib/navigation/breadcrumbs.ts";
import { SELLER_FALLBACK_NAVIGATION_PERSONA } from "@/lib/navigation/persona.ts";
import { WORKSPACE_SIDEBAR_SURFACES } from "@/lib/navigation/surfaces.ts";
import type { ResolvedNavigation } from "@/lib/navigation/types.ts";
import { useSellerPersonaId } from "@/lib/store/seller/hooks";
import { useSellerShopId, useSellerShopStore } from "@/lib/store/seller/shop-hooks";
import { sellerShopAccessForPersona } from "@/lib/store/seller/shop-types";

import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";
import { CommandPalette } from "@/components/navigation/CommandPalette";
import { NavLinkList } from "@/components/navigation/NavLinkList";
import { ShellNavigation } from "@/components/navigation/ShellNavigation";

export function SellerShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = useTranslations("Seller");
  const tr = (key: string) => t(key as Parameters<typeof t>[0]);
  const tShell = useTranslations("Navigation.shell");
  const personaId = useSellerPersonaId();
  const shopId = useSellerShopId();
  const storedStatus = useSellerShopStore((state) => state.status);
  const access = sellerShopAccessForPersona(personaId);
  const isOwner = access === "owner";
  const isCareU = access === "first_party";
  const persona = prototypePersonaOptions.find((option) => option.mockPersonaId === personaId);
  const shopResult = shopId ? getMockShopById(shopId) : null;
  const shop = shopResult && (shopResult.scenario === "default" || shopResult.scenario === "success")
    ? shopResult.data
    : null;
  const status = storedStatus ?? shop?.status ?? null;
  const roleLabelKey = isOwner ? "roles.owner" : isCareU ? "roles.firstParty" : "roles.catalogue";
  const statusLabelKey = status ? `shopStatus.statusLabels.${status}` : null;

  function renderShell(navigation: ResolvedNavigation) {
    return (
      <PageContainer className="space-y-6 py-8 sm:py-12">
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
          <div className="flex flex-col items-start gap-2 sm:items-end">
            {persona ? (
              <div className="rounded-xl bg-muted px-3 py-2 text-sm">
                <span className="text-muted-foreground">{tr("viewingAs")}: </span>
                <span className="font-medium">{pickText(persona.label, locale)}</span>
              </div>
            ) : null}
            <CommandPalette />
          </div>
        </header>

        <div className="space-y-4">
          <Breadcrumbs
            items={workspaceBreadcrumbItems(navigation)}
            label={tShell("breadcrumbs")}
            locale={locale}
          />
          <NavLinkList
            items={navigation.items}
            groups={navigation.groups}
            grouped
            locale={locale}
            showIcons
            containerClassName="space-y-4"
            listClassName="flex flex-wrap gap-2"
            itemClassName="rounded-md border px-3 py-2 text-sm"
            activeClassName="border-primary bg-primary text-primary-foreground"
            parentClassName="border-primary/50 text-primary"
            groupHeadingClassName="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
          />
        </div>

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

  return (
    <>
      <ShellNavigation
        area="seller"
        locale={locale}
        surfaces={WORKSPACE_SIDEBAR_SURFACES}
        fallbackPathname="/seller"
        fallbackPersona={SELLER_FALLBACK_NAVIGATION_PERSONA}
        fallback={renderShell}
      >
        {renderShell}
      </ShellNavigation>
    </>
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
