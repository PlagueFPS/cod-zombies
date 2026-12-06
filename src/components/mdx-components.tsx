import type { MDXComponents } from "mdx/types"
import type { ComponentPropsWithoutRef } from "react"
import { Predicate } from "effect"
import { ExternalLinkIcon } from "lucide-react"
import { ExternalLink } from "@/components/external-link"
import { RichBlockquote } from "@/components/rich-blockquote"
import { Heading2, Heading3, Heading4 } from "@/components/rich-headings"
import { OrderedList, UnorderedList } from "@/components/rich-text-lists"
import { ScrollArea } from "@/components/ui/scroll-area"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { omitUndefined } from "@/utils/omit-undefined"
import { isInternalHref, slugify } from "@/utils/shared-functions"
import { CustomLink } from "./custom-link"

export const mdxComponents: MDXComponents = {
	h1: ({ children, ...props }: ComponentPropsWithoutRef<"h1">) => <h1 {...props}>{children}</h1>,
	h2: ({ children, ...props }: ComponentPropsWithoutRef<"h2">) => (
		<Heading2 id={slugify(Predicate.isString(children) ? children : "")} {...props}>
			{children}
		</Heading2>
	),
	h3: ({ children, ...props }: ComponentPropsWithoutRef<"h3">) => (
		<Heading3 id={slugify(Predicate.isString(children) ? children : "")} {...props}>
			{children}
		</Heading3>
	),
	h4: ({ children, ...props }: ComponentPropsWithoutRef<"h4">) => (
		<Heading4 id={slugify(Predicate.isString(children) ? children : "")} {...props}>
			{children}
		</Heading4>
	),
	a: ({ href, children, ...props }: ComponentPropsWithoutRef<"a">) => {
		if (Predicate.isNotNullish(href) && Predicate.isTruthy(href) && isInternalHref(href)) {
			return (
				<CustomLink
					href={href}
					{...omitUndefined(props)}
					className="text-primary underline underline-offset-4 hover:no-underline"
				>
					{children}
				</CustomLink>
			)
		}

		return (
			<ExternalLink href={href} {...props} className="inline-flex w-fit items-center no-underline">
				{children}
				<ExternalLinkIcon className="ml-1 h-4 w-4" />
			</ExternalLink>
		)
	},
	ul: ({ children, ...props }: ComponentPropsWithoutRef<"ul">) => (
		<UnorderedList {...props}>{children}</UnorderedList>
	),
	ol: ({ children, ...props }: ComponentPropsWithoutRef<"ol">) => (
		<OrderedList {...props}>{children}</OrderedList>
	),
	blockquote: ({ children, ...props }: ComponentPropsWithoutRef<"blockquote">) => (
		<RichBlockquote {...props}>{children}</RichBlockquote>
	),
	hr: ({ children, ...props }: ComponentPropsWithoutRef<"hr">) => (
		<hr {...props} className="my-2" />
	),

	table: ({ children, ...props }: ComponentPropsWithoutRef<"table">) => (
		<div className="my-8 overflow-hidden rounded-lg border shadow-xl dark:shadow-none">
			{/* Fades whichever edge has more columns past it, a quiet hint on phones that the table scrolls. */}
			<ScrollArea scrollFade>
				<table data-slot="table" className="w-full caption-bottom text-sm" {...props}>
					{children}
				</table>
			</ScrollArea>
		</div>
	),
	thead: ({ children, ...props }: ComponentPropsWithoutRef<"thead">) => (
		<TableHeader className="rounded-t-xl dark:border-brand-700" {...props}>
			{children}
		</TableHeader>
	),
	tbody: ({ children, ...props }: ComponentPropsWithoutRef<"tbody">) => (
		<TableBody {...props}>{children}</TableBody>
	),
	tr: ({ children, ...props }: ComponentPropsWithoutRef<"tr">) => (
		<TableRow
			className="in-[tbody]:text-brand-foreground in-[tbody]:odd:bg-brand-50 in-[tbody]:hover:bg-brand-100 dark:in-[tbody]:odd:bg-muted/10 dark:in-[tbody]:hover:bg-muted/50"
			{...props}
		>
			{children}
		</TableRow>
	),
	th: ({ children, ...props }: ComponentPropsWithoutRef<"th">) => (
		<TableHead className="text-brand-foreground" {...props}>
			{children}
		</TableHead>
	),
	td: ({ children, ...props }: ComponentPropsWithoutRef<"td">) => (
		<TableCell {...props}>{children}</TableCell>
	),
}

export function mergeMdxComponents(overrides?: MDXComponents): MDXComponents {
	return { ...mdxComponents, ...overrides }
}
