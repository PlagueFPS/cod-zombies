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

const CLASS_PROP_PATTERN = /^(?:class|[a-z][A-Za-z0-9]*Class)$/

function containsRawClassString(node: ESTree.Node): boolean {
	if (node.type === "Literal") {
		return Predicate.isString(node.value) && Str.trim(node.value) !== ""
	}

	if (node.type === "TemplateLiteral") {
		return Arr.some(node.quasis, quasi => Str.trim(quasi.value.raw) !== "")
	}

	if (node.type === "ConditionalExpression") {
		return containsRawClassString(node.consequent) || containsRawClassString(node.alternate)
	}

	if (node.type === "LogicalExpression") {
		return containsRawClassString(node.left) || containsRawClassString(node.right)
	}

	if (node.type === "ParenthesizedExpression") {
		return containsRawClassString(node.expression)
	}

	return false
}

function isInsideClassHelper(node: ESTree.Node): boolean {
	let current = node.parent

	while (current !== undefined && current !== null) {
		if (
			current.type === "CallExpression" &&
			current.callee.type === "Identifier" &&
			(current.callee.name === "cn" || current.callee.name === "classTable")
		) {
			return true
		}

		current = current.parent
	}

	return false
}

/**
 * Require wrapping raw Tailwind class strings in `cn(...)` inside `.class(...)`,
 * `{ class / *Class: ... }`, and `Icon(h, icon, ...)` so `@shadcn/lint` checks
 * them and `oxfmt` sorts them.
 */
const requireCnClassesRule = defineRule({
	meta: {
		type: "suggestion",
		fixable: "code",
		docs: {
			description:
				"Wrap raw class strings in cn(...) so @shadcn/lint and sortTailwindcss check and sort them.",
		},
		messages: {
			requireCn:
				"Wrap raw class strings in cn(...) so @shadcn/lint and sortTailwindcss can check and sort them.",
		},
	},
	createOnce(context) {
		let hasCnImport = false
		let addedImport = false
		let insertTarget: ESTree.Node | null = null

		function reportAndFix(node: ESTree.Node) {
			if (!containsRawClassString(node) || isInsideClassHelper(node)) return

			context.report({
				node,
				messageId: "requireCn",
				fix(fixer) {
					const text = context.sourceCode.getText(node)
					const wrap = fixer.replaceText(node, `cn(${text})`)

					if (hasCnImport || addedImport || insertTarget === null) return wrap

					addedImport = true

					return [fixer.insertTextBefore(insertTarget, 'import { cn } from "cn"\n'), wrap]
				},
			})
		}

		return {
			Program(program) {
				hasCnImport = false
				addedImport = false
				insertTarget = null

				let firstImport: ESTree.Node | null = null

				for (const stmt of program.body) {
					if (stmt.type === "ImportDeclaration") {
						if (firstImport === null) firstImport = stmt

						if (
							stmt.source.value === "cn" &&
							Arr.some(
								stmt.specifiers,
								spec => spec.type === "ImportSpecifier" && spec.local.name === "cn",
							)
						) {
							hasCnImport = true
						}
					}
				}

				insertTarget = firstImport ?? program.body[0] ?? null
			},
			CallExpression(node) {
				if (
					node.callee.type === "MemberExpression" &&
					!node.callee.computed &&
					node.callee.property.type === "Identifier" &&
					node.callee.property.name === "class"
				) {
					const arg = node.arguments[0]

					if (arg !== undefined && arg.type !== "SpreadElement") {
						reportAndFix(arg)
					}

					return
				}

				if (node.callee.type === "Identifier" && node.callee.name === "Icon") {
					const arg = node.arguments[2]

					if (arg !== undefined && arg.type !== "SpreadElement") {
						reportAndFix(arg)
					}
				}
			},
			Property(node) {
				if (node.computed || node.kind !== "init") return

				if (node.parent?.type !== "ObjectExpression") return

				const keyName =
					node.key.type === "Identifier"
						? node.key.name
						: node.key.type === "Literal" && Predicate.isString(node.key.value)
							? node.key.value
							: null

				if (keyName === null || !CLASS_PROP_PATTERN.test(keyName)) return

				reportAndFix(node.value)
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
		"require-cn-classes": requireCnClassesRule,
	},
})

export default projectPlugin
