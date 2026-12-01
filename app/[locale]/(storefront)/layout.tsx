import { getLocale } from "next-intl/server";
import StorefrontHeader from "@/components/storefront/header/StorefrontHeader";
import StorefrontFooter from "@/components/storefront/StorefrontFooter";
import { ContentPrototypePreview } from "@/components/storefront/content/ContentPrototypePreview";
import { ShellSkipLink } from "@/components/navigation/ShellSkipLink";
import type { Locale } from "@/lib/i18n/routing";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = (await getLocale()) as Locale;

  return (
    <ContentPrototypePreview locale={locale}>
      <ShellSkipLink />
      <StorefrontHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <StorefrontFooter />
    </ContentPrototypePreview>
  );
}
