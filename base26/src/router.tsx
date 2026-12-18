import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    // Keep indexed /work, /about and /contact URLs while the lobby owns /.
    rewrite: {
      input: ({ url }) => {
        if (/^\/2026\/?$/.test(url.pathname)) url.pathname = "/";
        return url;
      },
      output: ({ url }) => {
        if (url.pathname === "/") url.pathname = "/2026";
        return url;
      },
    },
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
