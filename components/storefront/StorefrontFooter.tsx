import { cacheLife } from "next/cache";
import { locale as getRootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { RegistryNavLinks } from "@/components/navigation/RegistryNavLinks";
import { STOREFRONT_FOOTER_SURFACES } from "@/lib/navigation/surfaces.ts";
import type { Locale } from "@/lib/i18n/routing";

async function getFooterYear(): Promise<number> {
  "use cache";
  cacheLife("days");

  return new Date().getFullYear();
}

export default async function StorefrontFooter() {
  const rawLocale = await getRootLocale();
  const locale: Locale = rawLocale === "bn" ? "bn" : "en";
  const t = await getTranslations("Support");
  const year = await getFooterYear();

  const trustCues = [t("footerTrustDelivery"), t("footerTrustCod"), t("footerTrustSupport")];

  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto w-full max-w-360 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-1">
            <div className="space-y-2">
              <p className="text-base font-semibold" translate="no">CareU</p>
              <p className="max-w-xs text-sm text-muted-foreground">{t("description")}</p>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {trustCues.map((cue) => (
                <li key={cue} className="inline-flex items-start gap-2">
                  <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/70" />
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-4">
            <RegistryNavLinks
              area="storefront"
              locale={locale}
              surfaces={STOREFRONT_FOOTER_SURFACES}
              grouped
              containerClassName="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4"
              listClassName="space-y-1.5"
              itemClassName="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            />
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2 border-t pt-6 text-xs text-muted-foreground sm:mt-8 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} CareU</p>
          <p>{t("prototypeNote")}</p>
        </div>
      </div>
    </footer>
  );
}
