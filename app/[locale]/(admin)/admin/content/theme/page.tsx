import type { Metadata } from "next";
import { ContentThemeRouteContent } from "@/components/admin/content/content-route-content";
import {
  ContentRouteSuspense,
  contentAreaMetadata,
  type ContentSearchParams,
} from "@/components/admin/content/content-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return contentAreaMetadata("theme");
}

export default function ContentThemePage({
  searchParams,
}: {
  searchParams: Promise<ContentSearchParams>;
}) {
  return (
    <ContentRouteSuspense>
      <ContentThemeRouteContent searchParams={searchParams} />
    </ContentRouteSuspense>
  );
}
