import { RegistryLink } from "@/components/navigation/RegistryLink";
import { STOREFRONT_MEGA_MENU_SURFACES } from "@/lib/navigation/surfaces.ts";
import type { Locale } from "@/lib/i18n/routing";

type MegaMenuLinkProps = {
  href: string;
  locale: Locale;
  className?: string;
};

/** Registry-backed category link inside a mega panel. */
export default function MegaMenuLink({
  href,
  locale,
  className,
}: MegaMenuLinkProps) {
  return (
    <RegistryLink
      area="storefront"
      href={href}
      locale={locale}
      surfaces={STOREFRONT_MEGA_MENU_SURFACES}
      className={className}
    />
  );
}
