import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import type { Locale } from "@/lib/i18n/routing";
import type { MockScenario } from "@/lib/mock/types";
import { getShopBrowseResult } from "@/lib/mock/browse";
import { BrowseView } from "@/components/storefront/browse/BrowseView";

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const locale = (await getLocale()) as Locale;
  const scenario: MockScenario | undefined =
    typeof sp.scenario === "string" &&
    (sp.scenario === "default" ||
      sp.scenario === "empty" ||
      sp.scenario === "loading" ||
      sp.scenario === "error" ||
      sp.scenario === "success")
      ? sp.scenario
      : undefined;
  const query = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "scenario") continue;
    if (Array.isArray(v)) v.forEach((x) => query.append(k, x));
    else if (v != null) query.set(k, v);
  }
  const result = getShopBrowseResult(query, scenario ? { scenario } : undefined);

  if (result.scenario === "error") {
    return (
      <BrowseView
        locale={locale}
        basePath="/shop"
        searchParamsString={query.toString()}
        result={{ kind: "error" }}
        mode="shop"
      />
    );
  }
  if (!result.data) {
    return (
      <BrowseView
        locale={locale}
        basePath="/shop"
        searchParamsString={query.toString()}
        result={{ kind: "not_found" }}
        mode="shop"
      />
    );
  }
  const data = result.data;
  const kind = data.items.length === 0 ? "no_results" : "ok";
  return (
    <BrowseView
      locale={locale}
      basePath="/shop"
      searchParamsString={query.toString()}
      result={{ kind, data }}
      mode="shop"
    />
  );
}
