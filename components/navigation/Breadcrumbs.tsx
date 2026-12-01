import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { withLocale } from "@/lib/i18n/url";
import type { Locale } from "@/lib/i18n/routing";
import type { BreadcrumbItem } from "@/lib/navigation/breadcrumbs.ts";

import { NavLabel } from "./NavLabel";

type BreadcrumbsProps = {
  items: readonly BreadcrumbItem[];
  label: string;
  locale: Locale;
};

/** Shared breadcrumb trail: full path on desktop, parent plus current on phone. */
export function Breadcrumbs({ items, label, locale }: BreadcrumbsProps) {
  if (items.length === 0) return null;
  const last = items.length - 1;

  return (
    <nav aria-label={label} className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => {
          const isLast = index === last;
          const visibleOnPhone = isLast || index === last - 1;

          return (
            <li
              key={`${index}-${item.href ?? "current"}`}
              data-mobile-hidden={visibleOnPhone ? undefined : "true"}
              className="breadcrumb-item inline-flex items-center gap-1.5"
            >
              {index > 0 ? (
                <ChevronRightIcon aria-hidden="true" className="size-4" />
              ) : null}
              {item.href && !isLast ? (
                <Link
                  href={withLocale(locale, item.href)}
                  className="rounded-sm hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <NavLabel descriptor={item.labelDescriptor} />
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={isLast ? "font-medium text-foreground" : undefined}
                >
                  <NavLabel descriptor={item.labelDescriptor} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
