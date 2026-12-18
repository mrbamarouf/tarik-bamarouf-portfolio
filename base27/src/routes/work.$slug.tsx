import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useLanguage, siteCopy } from "@/lib/language";
import { getProjectImageMetadata, PROJECT_HERO_IMAGE_SIZES } from "@/lib/projectImages";
import {BY_SLUG as originalProjects} from "@/lib/case-studies";
import {kayanStudy} from "@/components/city/kayanData";
const BY_SLUG:typeof originalProjects={...originalProjects,"kayan-tuwaiq":kayanStudy("en") as unknown as (typeof originalProjects)[keyof typeof originalProjects]};
const SITE_URL = "https://tarikbamarouf.com";
import { legacyProjects as LEGACY_PROJECT_SLUGS } from "@/components/city/plots";
export const Route = createFileRoute("/work/$slug")({
  head: ({ params }) => {
    const canonicalSlug = LEGACY_PROJECT_SLUGS[params.slug] ?? params.slug;
    const p = BY_SLUG[canonicalSlug];
    const title = p ? `${p.name} | Tarik Bamarouf` : "Project | Tarik Bamarouf";
    const desc = p?.intro ?? "Selected project by Tarik Bamarouf.";
    const canonicalUrl = `${SITE_URL}/2027/work/${canonicalSlug}`;
    const heroImage = p ? getProjectImageMetadata(p.image) : undefined;
    const links = p
      ? [
          {
            rel: "preload",
            as: "image",
            href: p.image,
            fetchPriority: "high" as const,
            ...(heroImage?.srcSet
              ? {
                  imageSrcSet: heroImage.srcSet,
                  imageSizes: PROJECT_HERO_IMAGE_SIZES,
                }
              : {}),
          },
          { rel: "canonical", href: canonicalUrl },
        ]
      : [];

    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { property: "og:url", content: canonicalUrl },
        { name: "twitter:card", content: "summary_large_image" },
        ...(p ? [{ property: "og:image", content: new URL(p.image, SITE_URL).href }] : []),
      ],
      links,
    };
  },
  loader: ({ params }) => {
    const legacyTarget = LEGACY_PROJECT_SLUGS[params.slug];
    if (legacyTarget) {
      throw redirect({
        to: "/work/$slug",
        params: { slug: legacyTarget },
        statusCode: 301,
      });
    }

    const project = BY_SLUG[params.slug];
    if (!project) throw notFound();
    return project.slug;
  },
  component: () => null,
  notFoundComponent: ProjectNotFound,
});

function ProjectNotFound() {
  const { language } = useLanguage();
  const t = siteCopy[language].project;
  return (
    <aside className="atlas-missing">
      <p>{t.notFound}</p>
      <Link to="/work">{t.returnToIndex}</Link>
    </aside>
  );
}
