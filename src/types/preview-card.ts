/** How a listing card loads its image. Cards on the first screen load eagerly. */
export interface CardLoading {
	readonly loading?: "lazy" | "eager" | undefined
	/** Only for the one image that is likely the largest on the first screen. */
	readonly fetchPriority?: "high" | undefined
}
