import { createFileRoute } from "@tanstack/react-router";
import aboutImg from "@/assets/about.webp";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About | Tarik Bamarouf" },
      {
        name: "description",
        content:
          "An independent digital studio for Website Design, UX/UI, Responsive Experiences and Front-End Development.",
      },
      { property: "og:title", content: "About | Tarik Bamarouf" },
      {
        property: "og:description",
        content:
          "Website Design, UX/UI, Responsive Experiences and Front-End Development shaped by one independent studio.",
      },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: "https://tarikbamarouf.com/about" },
      {
        property: "og:image",
        content: new URL(aboutImg, "https://tarikbamarouf.com").href,
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://tarikbamarouf.com/about" }],
  }),
  component: () => null,
});
