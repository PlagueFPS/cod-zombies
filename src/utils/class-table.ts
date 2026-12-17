type ClassTableEntry = string | undefined | { readonly [key: PropertyKey]: ClassTableEntry }

/**
 * Marks a lookup table whose values are Tailwind classes, so `@shadcn/lint`
 * checks them and `oxfmt` sorts them. It is registered in `vite.config.ts`.
 *
 * Put `satisfies` inside the call: `classTable({ ... } satisfies Record<K, V>)`.
 * With a type argument instead, the linter follows the table from the
 * `className` that reads it and skips the theme-color and unknown-class checks.
 */
export function classTable<T extends Readonly<Record<PropertyKey, ClassTableEntry>>>(
	table: T,
): Readonly<T> {
	return table
}
