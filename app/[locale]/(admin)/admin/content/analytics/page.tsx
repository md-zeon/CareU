import type { Metadata } from "next";
import { ContentAnalyticsRouteContent } from "@/components/admin/content/content-route-content";
import {
  ContentRouteSuspense,
  contentAreaMetadata,
  type ContentSearchParams,
} from "@/components/admin/content/content-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return contentAreaMetadata("analytics");
}

export default function ContentAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<ContentSearchParams>;
}) {
  return (
    <ContentRouteSuspense>
      <ContentAnalyticsRouteContent searchParams={searchParams} />
    </ContentRouteSuspense>
  );
}
