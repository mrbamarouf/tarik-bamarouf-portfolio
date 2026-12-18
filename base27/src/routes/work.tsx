import { createFileRoute } from "@tanstack/react-router";
import { Outlet } from "@tanstack/react-router";
import { portfolioProjects } from "@/lib/portfolio-projects";

export const Route = createFileRoute("/work")({
  head: ({ matches }) => {
    if (matches.at(-1)?.routeId !== "/work") {
      return {};
    }

    return {
      meta: [
        { title: "Work | Tarik Bamarouf" },
        {
          name: "description",
          content:
            "Selected Website Design, UX/UI, Responsive Experience, and Front-End Development work by Tarik Bamarouf.",
        },
        { property: "og:title", content: "Work | Tarik Bamarouf" },
        {
          property: "og:description",
          content:
            "An editorial archive of Website Design, UX/UI, Responsive Experience, and Front-End Development work.",
        },
        { property: "og:type", content: "website" },
        { property: "og:url", content: "https://tarikbamarouf.com/2027/work" },
        {
          property: "og:image",
          content: new URL(portfolioProjects[0].img, "https://tarikbamarouf.com").href,
        },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: "https://tarikbamarouf.com/2027/work" }],
    };
  },
  component: Outlet,
});
