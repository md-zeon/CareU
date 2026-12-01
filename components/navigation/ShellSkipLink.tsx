import { getTranslations } from "next-intl/server";

/** Translated skip link shared by the storefront, seller and admin shells. */
export async function ShellSkipLink() {
  const t = await getTranslations("Navigation.shell");

  return <a href="#main" className="skip-link">{t("skipToMain")}</a>;
}
