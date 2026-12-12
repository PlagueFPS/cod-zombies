import { Array as Arr, Option, Predicate, String as Str } from "effect"
import { defineRule, eslintCompatPlugin, type ESTree } from "vite-plus/lint/plugins"

function toPosixPath(filePath: string): string {
	return Str.replaceAll("\\", "/")(filePath)
}

function resolveSrcAlias(filename: string, rawImport: string): string | null {
	const normalized = toPosixPath(filename)
	const srcMarker = "/src/"
	const srcIdx = Str.lastIndexOf(srcMarker)(normalized)

	if (Option.isNone(srcIdx)) return null

	const relFile = Str.slice(srcIdx.value + srcMarker.length)(normalized)
	const segments = Arr.dropRight(Str.split("/")(relFile), 1)

	for (const part of Str.split("/")(rawImport)) {
		if (part === "" || part === ".") continue

		if (part === "..") {
			if (segments.length === 0) return null

			segments.pop()
		} else {
			segments.push(part)
		}
	}

	return `@/${Arr.join("/")(segments)}`
}

/** Require `@/*` imports inside `src/` instead of relative `./` or `../` paths. */
const preferAtAliasRule = defineRule({
	meta: {
		type: "suggestion",
		docs: {
			description: "Use the `@/*` tsconfig path alias for static imports inside `src/`.",
		},
		messages: {
			preferAlias: 'Use the "@/" alias instead of relative import "{{raw}}": "{{replacement}}".',
		},
	},
	createOnce(context) {
		function checkSource(source: ESTree.StringLiteral | null | undefined) {
			if (source === null || source === undefined) return

			const raw = source.value

			if (!Str.startsWith("./")(raw) && !Str.startsWith("../")(raw)) return

			const replacement = resolveSrcAlias(context.filename, raw)

			if (replacement === null) return

			context.report({
				node: source,
				messageId: "preferAlias",
				data: { raw, replacement },
			})
		}

		return {
			ImportDeclaration(node) {
				checkSource(node.source)
			},
			ExportNamedDeclaration(node) {
				checkSource(node.source)
			},
			ExportAllDeclaration(node) {
				checkSource(node.source)
			},
		}
	},
})

function isAtAliasString(node: ESTree.Node): boolean {
	if (node.type === "Literal" && Predicate.isString(node.value)) {
		return Str.startsWith("@/")(node.value)
	}

	if (node.type === "TemplateLiteral") {
		const first = node.quasis[0]

		return first !== undefined && Str.startsWith("@/")(first.value.raw)
	}

	return false
}

/** Disallow `@/` paths in `import.meta.glob()` and dynamic `import()`. */
const noAliasInViteDynamicImportRule = defineRule({
	meta: {
		type: "problem",
		docs: {
			description:
				"Disallow `@/` alias paths in `import.meta.glob()` and dynamic `import()`; use relative paths instead.",
		},
		messages: {
			noAliasDynamic:
				'Use a relative path ("./" or "../") instead of "@/" in dynamic import(). Vite resolves these strings itself.',
			noAliasGlob:
				'Use a relative ("./" or "../") or root-relative ("/src/...") path instead of "@/" in import.meta.glob().',
		},
	},
	createOnce(context) {
		return {
			ImportExpression(node) {
				if (isAtAliasString(node.source)) {
					context.report({ node: node.source, messageId: "noAliasDynamic" })
				}
			},
			CallExpression(node) {
				if (
					node.callee.type !== "MemberExpression" ||
					node.callee.computed ||
					node.callee.property.type !== "Identifier" ||
					node.callee.property.name !== "glob" ||
					node.callee.object.type !== "MetaProperty" ||
					node.callee.object.meta.name !== "import" ||
					node.callee.object.property.name !== "meta"
				) {
					return
				}

				const firstArg = node.arguments[0]

				if (firstArg === undefined) return

				if (firstArg.type === "ArrayExpression") {
					for (const element of firstArg.elements) {
						if (element !== null && element.type !== "SpreadElement" && isAtAliasString(element)) {
							context.report({ node: element, messageId: "noAliasGlob" })
						}
					}

					return
				}

				if (isAtAliasString(firstArg)) {
					context.report({ node: firstArg, messageId: "noAliasGlob" })
				}
			},
		}
	},
})

/** Require importing `cn` from the `cn` package rather than redefining or importing it elsewhere. */
const useCnPackageRule = defineRule({
	meta: {
		type: "problem",
		docs: {
			description: 'Import `cn` from the `"cn"` package instead of defining a local helper.',
		},
		messages: {
			useCnPackage: 'Import `cn` from the "cn" package instead of defining or importing it here.',
		},
	},
	createOnce(context) {
		return {
			ImportDeclaration(node) {
				if (node.source.value === "cn") return

				if (node.source.value === "clsx" || node.source.value === "tailwind-merge") {
					context.report({ node, messageId: "useCnPackage" })

					return
				}

				for (const spec of node.specifiers) {
					if (spec.local.name === "cn") {
						context.report({ node: spec, messageId: "useCnPackage" })
					}
				}
			},
			FunctionDeclaration(node) {
				if (node.id !== null && node.id.name === "cn") {
					context.report({ node: node.id, messageId: "useCnPackage" })
				}
			},
			VariableDeclarator(node) {
				if (node.id.type === "Identifier" && node.id.name === "cn") {
					context.report({ node: node.id, messageId: "useCnPackage" })
				}
			},
		}
	},
})

const projectPlugin = eslintCompatPlugin({
	meta: { name: "project" },
	rules: {
		"prefer-at-alias": preferAtAliasRule,
		"no-alias-in-vite-dynamic-import": noAliasInViteDynamicImportRule,
		"use-cn-package": useCnPackageRule,
	},
})

export default projectPlugin
