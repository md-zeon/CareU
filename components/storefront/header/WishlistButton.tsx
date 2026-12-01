"use client";

import Link from "next/link";
import { HeartIcon } from "lucide-react";
import { withLocale } from "@/lib/i18n/url";
import type { Locale } from "@/lib/i18n/routing";
import type { ResolvedNavItem } from "@/lib/navigation/types";
import { useWishlistCount } from "@/lib/store/counts";

import { NavLabel } from "@/components/navigation/NavLabel";

type WishlistButtonProps = {
  item: ResolvedNavItem;
  locale: Locale;
};

/** Registry-backed wishlist icon with a count pill. */
export default function WishlistButton({ item, locale }: WishlistButtonProps) {
  const count = useWishlistCount();

  return (
    <Link
      href={withLocale(locale, item.href)}
      aria-current={item.active ? "page" : undefined}
      className="relative inline-flex size-11 items-center justify-center rounded-md transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:size-10"
    >
      <HeartIcon aria-hidden="true" className="size-5" />
      <span className="sr-only">
        <NavLabel descriptor={item.labelDescriptor} fallbackKey={item.fallbackLabelKey} />
      </span>
      {count > 0 && (
        <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-nano leading-4 font-semibold text-primary-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}
