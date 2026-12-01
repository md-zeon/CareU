"use client";

import { useTranslations } from "next-intl";

/** Client shell variant of the translated skip link. */
export function ShellSkipLinkClient() {
  const t = useTranslations("Navigation.shell");

  return <a href="#main" className="skip-link">{t("skipToMain")}</a>;
}
