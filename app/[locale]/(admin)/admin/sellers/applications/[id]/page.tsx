import type { Metadata } from "next";
import { ModerationDetailRouteContent } from "@/components/admin/moderation/moderation-route-content";
import {
  moderationDetailMetadata,
  ModerationRouteSuspense,
  type ModerationSearchParams,
} from "@/components/admin/moderation/moderation-route-helpers";

export const instant = false;

type DetailParams = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: DetailParams;
}): Promise<Metadata> {
  const { id } = await params;
  return moderationDetailMetadata("applications", id);
}

export default function ApplicationDetailPage({
  params,
  searchParams,
}: {
  params: DetailParams;
  searchParams: Promise<ModerationSearchParams>;
}) {
  return (
    <ModerationRouteSuspense>
      <ModerationDetailRouteContent flow="applications" params={params} searchParams={searchParams} />
    </ModerationRouteSuspense>
  );
}
