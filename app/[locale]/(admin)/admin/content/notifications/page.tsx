import type { Metadata } from "next";
import { ContentNotificationsRouteContent } from "@/components/admin/content/content-route-content";
import {
  ContentRouteSuspense,
  contentAreaMetadata,
  type ContentSearchParams,
} from "@/components/admin/content/content-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return contentAreaMetadata("notifications");
}

export default function ContentNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<ContentSearchParams>;
}) {
  return (
    <ContentRouteSuspense>
      <ContentNotificationsRouteContent searchParams={searchParams} />
    </ContentRouteSuspense>
  );
}
