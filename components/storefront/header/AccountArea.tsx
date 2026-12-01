import { getTranslations } from "next-intl/server";
import AccountAreaClient, { type AccountAreaLabels } from "./AccountAreaClient";
import type { Locale } from "@/lib/i18n/routing";

export type { AccountAreaLabels };

export type AccountAreaProps = {
  locale: Locale;
};

/**
 * Server leaf: translates the account-area labels and renders the persona-aware
 * client atom. It deliberately does not read the auth session — the prototype
 * switcher is the source of truth for the shell persona.
 */
export default async function AccountArea({ locale }: AccountAreaProps) {
  const t = await getTranslations("Header");
  const labels: AccountAreaLabels = {
    signIn: t("signIn"),
    register: t("register"),
    account: t("account"),
    sellerWorkspace: t("sellerWorkspace"),
    adminConsole: t("adminConsole"),
  };

  return <AccountAreaClient locale={locale} labels={labels} />;
}
