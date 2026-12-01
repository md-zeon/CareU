import { localizedBreadcrumbItems } from "@/lib/navigation/breadcrumbs.ts";
import type { Locale } from "@/lib/i18n/routing";
import type { BreadcrumbCrumb } from "@/lib/mock/support";

import { Breadcrumbs } from "@/components/navigation/Breadcrumbs";

export function SupportBreadcrumbs({
  locale,
  crumbs,
  label,
}: {
  locale: Locale;
  crumbs: readonly BreadcrumbCrumb[];
  label: string;
}) {
  return (
    <Breadcrumbs
      items={localizedBreadcrumbItems(crumbs, locale)}
      locale={locale}
      label={label}
    />
  );
}
