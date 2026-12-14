import { createFileRoute } from "@tanstack/react-router";
import cinematicHero from "@/assets/cinematic-hero.webp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tarik Bamarouf | Independent Digital Studio" },
      {
        name: "description",
        content:
          "Website Design, UX/UI, Responsive Experiences and Front-End Development for ambitious brands.",
      },
      {
        property: "og:title",
        content: "Tarik Bamarouf | Independent Digital Studio",
      },
      {
        property: "og:description",
        content:
          "Website Design, UX/UI, Responsive Experiences and Front-End Development crafted with clarity.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tarikbamarouf.com/" },
      {
        property: "og:image",
        content: new URL(cinematicHero, "https://tarikbamarouf.com").href,
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://tarikbamarouf.com/" }],
  }),
  component: () => null,
});
