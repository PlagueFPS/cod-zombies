/**
 * Marks a lookup table whose values are Tailwind classes, so `@shadcn/lint`
 * checks them. It is registered as a `variantFunction` in vite.config.ts.
 *
 * Put `satisfies` inside the call: `classTable({ ... } satisfies Record<K, V>)`.
 * With a type argument instead, the linter follows the table from the
 * `className` that reads it and skips the theme-color and unknown-class checks.
 */
export function classTable<T>(table: T): T {
	return table
}
