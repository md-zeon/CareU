import type { Metadata } from "next";
import { ContentNavigationRouteContent } from "@/components/admin/content/content-route-content";
import {
  ContentRouteSuspense,
  contentAreaMetadata,
  type ContentSearchParams,
} from "@/components/admin/content/content-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return contentAreaMetadata("navigation");
}

export default function ContentNavigationPage({
  searchParams,
}: {
  searchParams: Promise<ContentSearchParams>;
}) {
  return (
    <ContentRouteSuspense>
      <ContentNavigationRouteContent searchParams={searchParams} />
    </ContentRouteSuspense>
  );
}
