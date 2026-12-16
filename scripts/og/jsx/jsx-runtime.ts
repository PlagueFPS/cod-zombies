/** A tree for Takumi to draw, in the element shape it reads. */
export interface Element {
	readonly type: string | ((props: never) => Node)
	readonly props: object
	readonly key: string | null
}

export type Node = Element | string | number | false | null | undefined | ReadonlyArray<Node>

interface BoxProps {
	/** Tailwind classes, which Takumi resolves. */
	readonly tw?: string
	readonly style?: Readonly<Record<string, string | number>>
	readonly children?: Node
}

interface ImageProps extends BoxProps {
	/** The name an image was registered under. */
	readonly src: string
	readonly alt: string
}

export declare namespace JSX {
	type ElementType = Element["type"]

	interface ElementChildrenAttribute {
		readonly children: Node
	}

	interface IntrinsicAttributes {
		readonly key?: string
	}

	interface IntrinsicElements {
		readonly div: BoxProps
		readonly span: BoxProps
		readonly p: BoxProps
		readonly h1: BoxProps
		readonly img: ImageProps
	}
}

export const Fragment = ({ children }: { readonly children?: Node }): Node => children

export const jsx = (type: Element["type"], props: Element["props"], key?: string): Element => ({
	type,
	props,
	key: key ?? null,
})

export const jsxs = jsx
