"use client";

/** Resolver-backed desktop utility links in the main header row. */

import type { Locale } from "@/lib/i18n/routing";
import { STOREFRONT_HEADER_SURFACES } from "@/lib/navigation/surfaces.ts";
import type { ResolvedNavItem, ResolvedNavigation } from "@/lib/navigation/types.ts";

import { NavLink } from "@/components/navigation/NavLink";
import { ShellNavigation } from "@/components/navigation/ShellNavigation";

import CartButton from "./CartButton";
import WishlistButton from "./WishlistButton";

type HeaderNavLinksProps = {
  locale: Locale;
};

function itemById(
  navigation: ResolvedNavigation,
  routeId: string,
): ResolvedNavItem | undefined {
  return navigation.items.find((item) => item.routeId === routeId);
}

function renderLinks(navigation: ResolvedNavigation, locale: Locale) {
  const shop = itemById(navigation, "storefront-shop");
  const support = itemById(navigation, "storefront-support");
  const sell = itemById(navigation, "storefront-sell");
  const track = itemById(navigation, "announcement-track-order");
  const wishlist = itemById(navigation, "storefront-wishlist");
  const cart = itemById(navigation, "storefront-cart");

  return (
    <>
      {shop ? (
        <NavLink
          item={shop}
          locale={locale}
          showIcon
          className="hidden lg:inline-flex"
        />
      ) : null}
      {support ? (
        <NavLink
          item={support}
          locale={locale}
          className="hidden xl:inline-flex"
        />
      ) : null}
      {sell ? (
        <NavLink
          item={sell}
          locale={locale}
          className="hidden xl:inline-flex"
        />
      ) : null}
      {track ? (
        <NavLink
          item={track}
          locale={locale}
          showIcon
          className="hidden md:inline-flex"
        />
      ) : null}
      {wishlist ? <WishlistButton item={wishlist} locale={locale} /> : null}
      {cart ? <CartButton item={cart} locale={locale} /> : null}
    </>
  );
}

export default function HeaderNavLinks({ locale }: HeaderNavLinksProps) {
  return (
    <ShellNavigation
      area="storefront"
      locale={locale}
      surfaces={STOREFRONT_HEADER_SURFACES}
      fallback={(navigation) => renderLinks(navigation, locale)}
    >
      {(navigation) => renderLinks(navigation, locale)}
    </ShellNavigation>
  );
}
