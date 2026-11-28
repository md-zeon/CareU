import type { Metadata } from "next";
import { ModerationQueueRouteContent } from "@/components/admin/moderation/moderation-route-content";
import {
  moderationQueueMetadata,
  ModerationRouteSuspense,
  type ModerationSearchParams,
} from "@/components/admin/moderation/moderation-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return moderationQueueMetadata("shops");
}

export default function ShopQueuePage({
  searchParams,
}: {
  searchParams: Promise<ModerationSearchParams>;
}) {
  return (
    <ModerationRouteSuspense>
      <ModerationQueueRouteContent flow="shops" searchParams={searchParams} />
    </ModerationRouteSuspense>
  );
}
