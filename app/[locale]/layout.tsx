// src/app/[locale]/layout.tsx
import "@/app/globals.css";
import { locale as getRootLocale } from "next/root-params";
import { Hind_Siliguri, Inter } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { AbstractIntlMessages } from "next-intl";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { routing } from "@/lib/i18n/routing";
import { PrototypeSessionProvider } from "@/lib/prototype/session";
import { SharedPrototypeStoreProvider } from "@/lib/store/shared/provider";
import { AccountStoreProvider } from "@/lib/store/account/provider";
import { CustomerReturnStoreProvider } from "@/lib/store/account/return-requests-provider";
import { SupportStoreProvider } from "@/lib/store/support/provider";
import { SellerOnboardingStoreProvider } from "@/lib/store/seller/provider";
import { SellerShopStoreProvider } from "@/lib/store/seller/shop-provider";
import { SellerCatalogStoreProvider } from "@/lib/store/seller/catalog-provider";
import { SellerFulfillmentStoreProvider } from "@/lib/store/seller/fulfillment-provider";
import { SellerMoneyStoreProvider } from "@/lib/store/seller/money-provider";
import { SellerSupportDraftStoreProvider } from "@/lib/store/seller/support-draft-provider";
import { PrototypeChrome } from "@/components/prototype/PrototypeChrome";
import { PrototypeThemeInitScript } from "@/components/prototype/PrototypeThemeInitScript";
import { PrototypeThemeScope } from "@/components/prototype/PrototypeThemeScope";
import { NavigationConfigScope } from "@/components/navigation/NavigationConfigScope";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");

  return {
    metadataBase: new URL("https://careu.bd"),
    title: {
      default: t("title"),
      template: `%s | ${t("title")}`,
    },
    description: t("description"),
  };
}

type LocaleLayoutProps = {
  children: ReactNode;
};

export default async function LocaleLayout({ children }: LocaleLayoutProps) {
  const locale = await getRootLocale();

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const messages = (await import(`@/lib/i18n/messages/${locale}.json`)).default as AbstractIntlMessages & {
    Header?: AbstractIntlMessages;
    PrototypeAccess?: AbstractIntlMessages;
    Cart?: AbstractIntlMessages;
    Wishlist?: AbstractIntlMessages;
    Checkout?: AbstractIntlMessages;
    OrderConfirmation?: AbstractIntlMessages;
    Account?: AbstractIntlMessages;
    Addresses?: AbstractIntlMessages;
    Orders?: AbstractIntlMessages;
    OrderDetail?: AbstractIntlMessages;
    Tracking?: AbstractIntlMessages;
    Support?: AbstractIntlMessages;
    Seller?: AbstractIntlMessages;
    Admin?: AbstractIntlMessages;
    Navigation?: AbstractIntlMessages;
  };
  const clientMessages = {
    Header: messages.Header ?? {},
    PrototypeAccess: messages.PrototypeAccess ?? {},
    Cart: messages.Cart ?? {},
    Wishlist: messages.Wishlist ?? {},
    Checkout: messages.Checkout ?? {},
    OrderConfirmation: messages.OrderConfirmation ?? {},
    Account: messages.Account ?? {},
    Addresses: messages.Addresses ?? {},
    Orders: messages.Orders ?? {},
    OrderDetail: messages.OrderDetail ?? {},
    Tracking: messages.Tracking ?? {},
    Support: messages.Support ?? {},
    Seller: messages.Seller ?? {},
    Admin: messages.Admin ?? {},
    Navigation: messages.Navigation ?? {},
  };

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${hindSiliguri.variable}`}
      suppressHydrationWarning
    >
      <head>
        <PrototypeThemeInitScript />
      </head>
      <body>
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <PrototypeSessionProvider>
            <SharedPrototypeStoreProvider>
              <SellerOnboardingStoreProvider>
                <SellerShopStoreProvider>
                  <SellerCatalogStoreProvider>
                    <SellerFulfillmentStoreProvider>
                      <SellerMoneyStoreProvider>
                        <SellerSupportDraftStoreProvider>
                          <AccountStoreProvider>
                            <CustomerReturnStoreProvider>
                              <SupportStoreProvider>
                                <PrototypeThemeScope>
                                  <NavigationConfigScope>
                                    {children}
                                    <PrototypeChrome />
                                  </NavigationConfigScope>
                                </PrototypeThemeScope>
                              </SupportStoreProvider>
                            </CustomerReturnStoreProvider>
                          </AccountStoreProvider>
                        </SellerSupportDraftStoreProvider>
                      </SellerMoneyStoreProvider>
                    </SellerFulfillmentStoreProvider>
                  </SellerCatalogStoreProvider>
                </SellerShopStoreProvider>
              </SellerOnboardingStoreProvider>
            </SharedPrototypeStoreProvider>
          </PrototypeSessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
