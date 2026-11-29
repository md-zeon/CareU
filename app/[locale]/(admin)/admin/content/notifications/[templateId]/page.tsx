import type { Metadata } from "next";
import { ContentTemplateDetailRouteContent } from "@/components/admin/content/content-route-content";
import {
  ContentRouteSuspense,
  contentTemplateMetadata,
  type ContentSearchParams,
} from "@/components/admin/content/content-route-helpers";

export const instant = false;

type ContentTemplateParams = Promise<{ templateId: string }>;

export async function generateMetadata({
  params,
}: {
  params: ContentTemplateParams;
}): Promise<Metadata> {
  const { templateId } = await params;
  return contentTemplateMetadata(templateId);
}

export default function ContentTemplateDetailPage({
  params,
  searchParams,
}: {
  params: ContentTemplateParams;
  searchParams: Promise<ContentSearchParams>;
}) {
  return (
    <ContentRouteSuspense>
      <ContentTemplateDetailRouteContent params={params} searchParams={searchParams} />
    </ContentRouteSuspense>
  );
}
