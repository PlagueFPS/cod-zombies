import type { QueryClient } from "@tanstack/react-query"
import geistLatinWoff2 from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url"
import { TanStackDevtools } from "@tanstack/react-devtools"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import {
	Outlet,
	HeadContent,
	Scripts,
	ScriptOnce,
	createRootRouteWithContext,
	useMatches,
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import { cn } from "cn"
import { Array as Arr, Predicate } from "effect"
import { lazy, Suspense } from "react"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { Toaster } from "@/components/ui/sonner"
import {
	IN_DEVELOPMENT,
	SITE_DESCRIPTION,
	SITE_TITLE,
	THEME_COLOR_OVERRIDE_ID,
	THEME_COLORS,
} from "@/utils/constants"
import appCss from "@/globals.css?url"

/** Dev-only: dynamic import so `react-scan` is omitted from production bundles. */
const ReactScan = import.meta.env.DEV ? lazy(() => import("../components/react-scan")) : null

interface RouterContext {
	serverUrl: string
	queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
	loader: ({ context }) => ({ serverUrl: context.serverUrl }),
	head: ({ loaderData }) => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1.0, interactive-widget=resizes-content",
			},
			{ name: "color-scheme", content: "light dark" },
			{ title: SITE_TITLE },
			{ name: "description", content: SITE_DESCRIPTION },
			{ name: "creator", content: "Angel Pichardo" },
			{ name: "verification", content: "wgrEcrtUWVglsvPl05UfwC8pqkk8KfP-uQellDbz-gs" },
			{ name: "category", content: "gaming" },
			{ property: "og:title", content: SITE_TITLE },
			{ property: "og:description", content: SITE_DESCRIPTION },
			{ property: "og:url", content: loaderData?.serverUrl },
			{ property: "og:image", content: `${loaderData?.serverUrl}/opengraph-image.png` },
			{ property: "og:image:height", content: "1200" },
			{ property: "og:image:width", content: "630" },
			{ property: "og:image:type", content: "image/png" },
			{ property: "og:type", content: "website" },
			{ property: "og:locale", content: "en_US" },
			{ property: "og:site_name", content: SITE_TITLE },
			{ property: "og:email", content: "contact@codzombiesguides.com" },
			{ property: "twitter:title", content: SITE_TITLE },
			{ property: "twitter:description", content: SITE_DESCRIPTION },
			{ property: "twitter:card", content: "summary_large_image" },
			{ property: "twitter:image", content: `${loaderData?.serverUrl}/opengraph-image.png` },
		],
		links: [
			{
				rel: "preload",
				href: geistLatinWoff2,
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{ rel: "stylesheet", href: appCss },
			{ rel: "icon", href: "/logo.png" },
		],
	}),
	/** Body scripts via `<Scripts />` — later than `head.scripts`, still framework-managed. */
	scripts: () => [
		{
			async: true,
			src: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2572200153117332",
			crossOrigin: "anonymous",
		},
	],
	shellComponent: RootLayout,
})

const themeScript = `
  (function() {
    try {
      const theme = localStorage.getItem('theme') || 'system';
      const isDark = theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', isDark);
      if (theme !== 'system') {
        var m = document.createElement('meta');
        m.id = '${THEME_COLOR_OVERRIDE_ID}';
        m.name = 'theme-color';
        m.content = isDark ? '${THEME_COLORS.dark}' : '${THEME_COLORS.light}';
        document.head.prepend(m);
      }
    } catch (e) {}
  })();
`

function RootLayout() {
	// A canvas route fills the screen under the header. A not-found or error page under it
	// renders as a normal page, so it keeps the footer. Check `error` as well as `status`:
	// while hydrating, a not-found match is still "pending" but already carries its error,
	// and the client must agree with the server's HTML.
	const isCanvas = useMatches({
		select: matches =>
			Arr.some(
				matches,
				match =>
					match.staticData.canvas === true &&
					Predicate.isNullish(match.error) &&
					match.status !== "notFound" &&
					match.status !== "error",
			),
	})

	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<HeadContent />
				{/* Outside `head()`: the router keeps one meta per name, which dropped the light tag. */}
				<meta
					name="theme-color"
					content={THEME_COLORS.light}
					media="(prefers-color-scheme: light)"
				/>
				<meta name="theme-color" content={THEME_COLORS.dark} media="(prefers-color-scheme: dark)" />
				<ScriptOnce>{themeScript}</ScriptOnce>
			</head>
			<body className={cn("flex min-h-svh flex-col", { "h-svh": isCanvas })}>
				<Header />
				<main className={cn("grow", isCanvas ? "relative min-h-0" : "mt-10 mb-4")}>
					<Outlet />
				</main>
				{!isCanvas && <Footer />}
				<Toaster richColors position="top-center" closeButton />
				<Scripts />
				{IN_DEVELOPMENT && (
					<TanStackDevtools
						config={{ position: "bottom-left" }}
						eventBusConfig={{ connectToServerBus: true }}
						plugins={[
							{
								name: "TanStack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
							{
								name: "TanStack Query",
								render: <ReactQueryDevtools />,
							},
						]}
					/>
				)}
			</body>
			{Predicate.isNotNullish(ReactScan) && Predicate.isTruthy(ReactScan) ? (
				<Suspense fallback={null}>
					<ReactScan />
				</Suspense>
			) : null}
		</html>
	)
}
