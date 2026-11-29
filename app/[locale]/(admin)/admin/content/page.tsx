import type { Metadata } from "next";
import {
  ContentHubRouteContent,
} from "@/components/admin/content/content-route-content";
import {
  ContentRouteSuspense,
  contentHubMetadata,
  type ContentSearchParams,
} from "@/components/admin/content/content-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return contentHubMetadata();
}

export default function ContentHubPage({
  searchParams,
}: {
  searchParams: Promise<ContentSearchParams>;
}) {
  return (
    <ContentRouteSuspense>
      <ContentHubRouteContent searchParams={searchParams} />
    </ContentRouteSuspense>
  );
}
