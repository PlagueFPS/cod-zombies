import type { Heading } from "@/components/table-of-contents"
import type { ContentPaths } from "@/types/generated/content-paths.gen"
import type { MDXContent } from "mdx/types"
import { queryOptions } from "@tanstack/react-query"
import { MDX_COMPONENT_QUERY_KEY, MDX_META_QUERY_KEY } from "@/data/query-keys"
import { loadMdxModule } from "@/lib/mdx-modules"

export interface MdxMetaQueryData {
	headings: Heading[]
	timeToRead: number
	lastModified: number
	lastModifiedFormatted: string
	/** Relative time computed on the server, e.g. "3 weeks ago" */
	lastModifiedRelative: string
}

export interface MdxComponentQueryData {
	Component: MDXContent
}

/** Query options for MDX metadata that can be dehydrated across SSR. */
export const mdxMetaQueryOptions = (id: string, filePath: ContentPaths) =>
	queryOptions({
		queryKey: [MDX_META_QUERY_KEY, id, filePath],
		queryFn: async (): Promise<MdxMetaQueryData> => {
			// Hydration reuses the dehydrated result, so only client navigation needs the manifest.
			const [{ headings, timeToRead }, { getLastModified }] = await Promise.all([
				loadMdxModule(filePath),
				import("../utils/content-meta"),
			])

			return {
				headings,
				timeToRead,
				...getLastModified(filePath),
			}
		},
		staleTime: Infinity,
	})

/** Query options for the compiled MDX component; excluded from SSR dehydration. */
export const mdxComponentQueryOptions = (id: string, filePath: ContentPaths) =>
	queryOptions({
		queryKey: [MDX_COMPONENT_QUERY_KEY, id, filePath],
		queryFn: async (): Promise<MdxComponentQueryData> => {
			const { default: Component } = await loadMdxModule(filePath)

			return { Component }
		},
		staleTime: Infinity,
	})
