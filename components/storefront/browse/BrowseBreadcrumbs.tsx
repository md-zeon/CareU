import { localizedBreadcrumbItems } from "@/lib/navigation/breadcrumbs.ts";
import type { BreadcrumbItem as LegacyBreadcrumbItem } from "@/lib/mock/browse";
import type { Locale } from "@/lib/i18n/routing";

import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";

export function BrowseBreadcrumbs({
  items,
  locale,
  label,
}: {
  items: LegacyBreadcrumbItem[];
  locale: Locale;
  label: string;
}) {
  return (
    <Breadcrumbs
      items={localizedBreadcrumbItems(items, locale)}
      locale={locale}
      label={label}
    />
  );
}
