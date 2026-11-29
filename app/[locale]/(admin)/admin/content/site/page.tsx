import type { Metadata } from "next";
import { ContentSiteRouteContent } from "@/components/admin/content/content-route-content";
import {
  ContentRouteSuspense,
  contentAreaMetadata,
  type ContentSearchParams,
} from "@/components/admin/content/content-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return contentAreaMetadata("site");
}

export default function ContentSitePage({
  searchParams,
}: {
  searchParams: Promise<ContentSearchParams>;
}) {
  return (
    <ContentRouteSuspense>
      <ContentSiteRouteContent searchParams={searchParams} />
    </ContentRouteSuspense>
  );
}
