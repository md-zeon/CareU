import type { Metadata } from "next";
import { ModerationHubRouteContent } from "@/components/admin/moderation/moderation-route-content";
import {
  moderationHubMetadata,
  ModerationRouteSuspense,
} from "@/components/admin/moderation/moderation-route-helpers";

export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return moderationHubMetadata();
}

export default function ModerationHubPage() {
  return (
    <ModerationRouteSuspense>
      <ModerationHubRouteContent />
    </ModerationRouteSuspense>
  );
}
