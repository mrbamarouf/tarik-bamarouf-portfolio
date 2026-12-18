import { createFileRoute } from "@tanstack/react-router";

const title = "Tarik Bamarouf | Portfolio";
const site = "https://tarikbamarouf.com/";
const image = site + "share/tarik-bamarouf-signature-42c4d24f.jpg";
const alt = "Tarik Bamarouf signature";
const description =
  "Website Design, UX/UI, Responsive Experiences and Front-End Development crafted with clarity.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      {
        name: "description",
        content:
          "Website Design, UX/UI, Responsive Experiences and Front-End Development for ambitious brands.",
      },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: site + "2027" },
      { property: "og:image", content: image },
      { property: "og:image:secure_url", content: image },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: alt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: alt },
    ],
    links: [{ rel: "canonical", href: "https://tarikbamarouf.com/2027" }],
  }),
  component: () => null,
});
