import type { Processor } from "unified"
import { gfmTableFromMarkdown } from "mdast-util-gfm-table"
import { gfmTable } from "micromark-extension-gfm-table"

/**
 * Pipe tables only. `remark-gfm` would also turn on autolinks, footnotes, task lists and `~`
 * strikethrough, which the guides are not written for.
 */
export function remarkGfmTable(this: Processor) {
	const data = this.data()
	const micromarkExtensions = (data.micromarkExtensions ??= [])
	const fromMarkdownExtensions = (data.fromMarkdownExtensions ??= [])

	micromarkExtensions.push(gfmTable())
	fromMarkdownExtensions.push(gfmTableFromMarkdown())
}
