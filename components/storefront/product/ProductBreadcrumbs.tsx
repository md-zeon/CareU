import { localizedBreadcrumbItems } from "@/lib/navigation/breadcrumbs.ts";
import type { Locale } from "@/lib/i18n/routing";
import type { PdpBreadcrumbItem } from "@/lib/mock/pdp";

import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";

export function ProductBreadcrumbs({
  items,
  locale,
  label,
}: {
  items: PdpBreadcrumbItem[];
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
