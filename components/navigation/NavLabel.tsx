import { useLocale, useTranslations } from "next-intl";

import type { NavigationLabelDescriptor } from "@/lib/navigation/types";

type NavLabelProps = {
  descriptor: NavigationLabelDescriptor;
  fallbackKey?: string;
};

/** Resolves registry message keys and validated bilingual admin literals. */
export function NavLabel({ descriptor, fallbackKey }: NavLabelProps) {
  const t = useTranslations();
  const locale = useLocale();

  if (descriptor.kind === "message") {
    return <>{t(descriptor.key)}</>;
  }

  const value = locale === "bn" ? descriptor.bn : descriptor.en;
  return <>{value || (fallbackKey ? t(fallbackKey) : "")}</>;
}
