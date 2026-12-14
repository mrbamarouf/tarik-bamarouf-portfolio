import { jeddahSun } from "@/components/city/sun";
import { Overture } from "@/components/city/Overture";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { City } from "@/components/city/City";
import { entrances } from "@/components/city/collection";
import { BidiText, LanguageProvider, siteCopy, useLanguage } from "@/lib/language";

declare const __APP_BUILD_VERSION__: string;

const GOOGLE_ANALYTICS_MEASUREMENT_ID = "G-Q94YGB4E3G";
const GOOGLE_ANALYTICS_SCRIPT_SRC = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_MEASUREMENT_ID}`;
const googleAnalyticsInitScript = `window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
window.gtag('js', new Date());
window.gtag('config', '${GOOGLE_ANALYTICS_MEASUREMENT_ID}');`;
const structuredData = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Tarik Bamarouf",
  url: "https://tarikbamarouf.com",
  email: "hello.tarikbamarouf@gmail.com",
  description:
    "Independent digital studio focused on Website Design, UX/UI, Responsive Experiences and Front-End Development.",
  founder: {
    "@type": "Person",
    name: "Tarik Bamarouf",
    url: "https://tarikbamarouf.com/about",
  },
  areaServed: "Worldwide",
});
const APP_BUILD_VERSION =
  typeof __APP_BUILD_VERSION__ === "string" && __APP_BUILD_VERSION__
    ? __APP_BUILD_VERSION__
    : "dev";
const APP_BUILD_VERSION_ENDPOINT = "/build-version.json";
const APP_SHELL_REFRESH_KEY = "tarik-bamarouf-shell-refresh-version";
const SITE_OWNED_CACHE_PATTERNS = [/tarik/i, /bamarouf/i, /portfolio/i, /tanstack-start/i];
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function NotFoundComponent() {
  const { language } = useLanguage();
  const labels = siteCopy[language].common;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          <BidiText>{labels.notFoundTitle}</BidiText>
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          <BidiText>{labels.notFoundBody}</BidiText>
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {labels.goHome}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const { language } = useLanguage();
  const labels = siteCopy[language].common;

  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          <BidiText>{labels.errorTitle}</BidiText>
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <BidiText>{labels.errorBody}</BidiText>
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {labels.tryAgain}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {labels.goHome}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Tarik Bamarouf | Independent Digital Studio" },
      {
        name: "description",
        content:
          "Website Design, UX/UI, Responsive Experiences and Front-End Development for ambitious brands.",
      },
      { name: "author", content: "Tarik Bamarouf" },
      {
        property: "og:title",
        content: "Tarik Bamarouf | Independent Digital Studio",
      },
      {
        property: "og:description",
        content:
          "Website Design, UX/UI, Responsive Experiences and Front-End Development for ambitious brands.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Tarik Bamarouf" },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "icon",
        type: "image/svg+xml",
        href: "/favicon.svg",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const { sunrise, sunset } = jeddahSun(new Date());
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <head>
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(()=>{let m;try{m=localStorage.getItem("tarik-2027-light")}catch{} const t=Date.now();document.documentElement.toggleAttribute("data-opening-dark",m==="night"||(m!=="day"&&(t<${sunrise}||t>=${sunset})))})()`,
          }}
        />
        <HeadContent />
        <script id="google-analytics-script" async src={GOOGLE_ANALYTICS_SCRIPT_SRC} />
        <script
          id="google-analytics-init"
          dangerouslySetInnerHTML={{ __html: googleAnalyticsInitScript }}
        />
        <script
          id="site-structured-data"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: structuredData }}
        />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>

        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [opening, setOpening] = useState(true);
  const finishOpening = useCallback(() => setOpening(false), []);
  useEffect(() => {
    if (!opening) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setTimeout(finishOpening, reduced.matches ? 680 : 5500);
    const restored = (e: PageTransitionEvent) => {
      if (e.persisted) finishOpening();
    };
    window.addEventListener("pageshow", restored);
    reduced.addEventListener?.("change", finishOpening);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", restored);
      reduced.removeEventListener?.("change", finishOpening);
    };
  }, [opening, finishOpening]);

  return (
    <QueryClientProvider client={queryClient}>
      <ProductionReliabilityGuards />
      <GoogleAnalyticsPageViews />
      {opening && <Overture finish={finishOpening} />}
      <PortfolioExperience opening={opening} />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}

function PortfolioExperience({ opening }: { opening: boolean }) {
  const path = useLocation({ select: (location) => location.pathname });
  const current = path.replace(/\/$/, "");
  return ["", "/about", "/contact", "/work"].includes(current) ||
    entrances.some((e) => current === "/work/" + e.slug) ? (
    <main className="site-main" inert={opening}>
      <City revealed={!opening} />
    </main>
  ) : null;
}

function isSiteOwnedCache(cacheName: string) {
  return SITE_OWNED_CACHE_PATTERNS.some((pattern) => pattern.test(cacheName));
}

function ProductionReliabilityGuards() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        )
        .catch(() => {
          // A service-worker cleanup failure must never block the page.
        });
    }

    if ("caches" in window) {
      window.caches
        .keys()
        .then((cacheNames) =>
          Promise.all(
            cacheNames.filter(isSiteOwnedCache).map((cacheName) => window.caches.delete(cacheName)),
          ),
        )
        .catch(() => {
          // Cache Storage is optional; ignore unsupported or restricted modes.
        });
    }
  }, []);

  useEffect(() => {
    if (import.meta.env.DEV || !APP_BUILD_VERSION || APP_BUILD_VERSION === "dev") return undefined;

    const controller = new AbortController();
    let cancelled = false;

    fetch(`${APP_BUILD_VERSION_ENDPOINT}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { version?: unknown; commit?: unknown } | null) => {
        if (cancelled || !payload) return;

        const deployedVersion =
          typeof payload.version === "string"
            ? payload.version
            : typeof payload.commit === "string"
              ? payload.commit
              : "";

        if (!deployedVersion || deployedVersion === APP_BUILD_VERSION) {
          window.sessionStorage.removeItem(APP_SHELL_REFRESH_KEY);
          return;
        }

        const refreshMarker = `${APP_BUILD_VERSION}->${deployedVersion}`;
        if (window.sessionStorage.getItem(APP_SHELL_REFRESH_KEY) === refreshMarker) return;

        window.sessionStorage.setItem(APP_SHELL_REFRESH_KEY, refreshMarker);
        window.location.reload();
      })
      .catch(() => {
        // Version checks are defensive only; a failed request should not affect visitors.
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return null;
}

function GoogleAnalyticsPageViews() {
  const location = useLocation();
  const hasTrackedInitialPageViewRef = useRef(false);

  useEffect(() => {
    if (!hasTrackedInitialPageViewRef.current) {
      hasTrackedInitialPageViewRef.current = true;
      return;
    }

    if (typeof window.gtag !== "function") return;

    const pagePath = `${location.pathname}${location.searchStr ?? ""}`;

    window.gtag("event", "page_view", {
      send_to: GOOGLE_ANALYTICS_MEASUREMENT_ID,
      page_title: document.title,
      page_location: `${window.location.origin}${location.href}`,
      page_path: pagePath,
    });
  }, [location.href, location.pathname, location.searchStr]);

  return null;
}
