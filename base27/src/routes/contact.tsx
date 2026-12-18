import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact | Tarik Bamarouf" },
      {
        name: "description",
        content:
          "Start a direct conversation about Website Design, UX/UI, Responsive Experiences, or Front-End Development.",
      },
      { property: "og:title", content: "Contact | Tarik Bamarouf" },
      {
        property: "og:description",
        content:
          "Start a direct conversation about Website Design, UX/UI, Responsive Experiences, or Front-End Development.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://tarikbamarouf.com/2027/contact" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://tarikbamarouf.com/2027/contact" }],
  }),
  component: () => null,
});
