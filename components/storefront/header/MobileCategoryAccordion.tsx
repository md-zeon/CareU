"use client";

import { useId } from "react";
import { useLocale, useTranslations } from "next-intl";

import { NavLink } from "@/components/navigation/NavLink";
import { ShellNavigation } from "@/components/navigation/ShellNavigation";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { Locale } from "@/lib/i18n/routing";
import { navigationRegistry } from "@/lib/navigation/registry";
import { STOREFRONT_MOBILE_DRAWER_SURFACES } from "@/lib/navigation/surfaces.ts";
import type { ResolvedNavItem, ResolvedNavigation } from "@/lib/navigation/types.ts";

const registryByRouteId = new Map(
  navigationRegistry.map((entry) => [entry.routeId, entry] as const),
);
const parentRouteIds = new Set(
  navigationRegistry
    .map((entry) => entry.parentRouteId)
    .filter((routeId): routeId is string => Boolean(routeId)),
);

export type MobileCategoryAccordionProps = { locale: Locale };

/** Categories-first mobile navigation, resolved through the shell navigation boundary. */
export default function MobileCategoryAccordion({
  locale,
}: MobileCategoryAccordionProps) {
  const t = useTranslations("Header");
  const tGlobal = useTranslations();
  const activeLocale = useLocale();
  const headingId = useId();

  const renderCategories = (navigation: ResolvedNavigation) => {
    const categoryItems =
      navigation.groups.find((group) => group.id === "categories")?.items ?? [];
    const parents = categoryItems.filter((item) =>
      parentRouteIds.has(item.routeId),
    );

    const labelText = (item: ResolvedNavItem) => {
      if (item.labelDescriptor.kind === "literal") {
        return activeLocale === "bn"
          ? item.labelDescriptor.bn
          : item.labelDescriptor.en;
      }
      return tGlobal(item.labelDescriptor.key);
    };

    return (
      <Accordion multiple className="gap-1">
        {parents.map((parent) => {
          const children = categoryItems.filter(
            (item) =>
              registryByRouteId.get(item.routeId)?.parentRouteId ===
              parent.routeId,
          );

          if (children.length === 0) {
            return (
              <NavLink
                key={parent.routeId}
                item={parent}
                locale={locale}
                className="min-h-11 px-3"
              />
            );
          }

          return (
            <AccordionItem key={parent.routeId} value={parent.routeId}>
              <div className="flex min-h-11 items-center gap-1">
                <NavLink
                  item={parent}
                  locale={locale}
                  className="min-h-11 flex-1 px-3"
                />
                <span className="shrink-0">
                  <AccordionTrigger
                    aria-label={`${t("browse")}: ${labelText(parent)}`}
                    className="min-h-11 w-11 shrink-0 justify-center p-0 py-0"
                  />
                </span>
              </div>
              <AccordionContent className="pb-1 pl-3 [&_a]:no-underline">
                <ul className="space-y-0.5">
                  {children.map((child) => (
                    <li key={child.routeId}>
                      <NavLink
                        item={child}
                        locale={locale}
                        className="min-h-11 px-3 text-sm font-normal"
                      />
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    );
  };

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-2 text-sm font-semibold">
        {t("categorySection")}
      </h2>
      <ShellNavigation
        area="storefront"
        locale={locale}
        surfaces={STOREFRONT_MOBILE_DRAWER_SURFACES}
        fallback={renderCategories}
      >
        {renderCategories}
      </ShellNavigation>
    </section>
  );
}
