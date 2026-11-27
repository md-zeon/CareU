import Link from "next/link";
import type { Locale } from "@/lib/i18n/routing";
import type { BreadcrumbCrumb } from "@/lib/mock/support";
import { pickText } from "@/components/storefront/home/home-utils";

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
    <nav aria-label={label} className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        {crumbs.map((crumb, index) => (
          <li key={`${crumb.href}-${index}`} className="flex items-center gap-1.5">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {index === crumbs.length - 1 ? (
              <span aria-current="page">{pickText(crumb.label, locale)}</span>
            ) : (
              <Link href={crumb.href} className="underline-offset-4 hover:text-foreground hover:underline">
                {pickText(crumb.label, locale)}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
