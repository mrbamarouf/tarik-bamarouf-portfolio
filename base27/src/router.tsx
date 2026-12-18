import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: false,
    rewrite: {
      input: ({url})=>{if(/^\/2027(?:\/|$)/.test(url.pathname))url.pathname=url.pathname.slice(5)||"/";return url;},
      output: ({url})=>{if(url.pathname!=="/"&&!url.pathname.startsWith("/2027/"))url.pathname="/2027"+url.pathname;return url;},
    },
    defaultPreloadStaleTime: 0,
  });

  return router;
};
