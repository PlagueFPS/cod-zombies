import type { FileRoutesByTo } from "@/routeTree.gen"
import { useHotkey } from "@tanstack/react-hotkeys"
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { Match, Predicate } from "effect"
import {
	ArrowDownIcon,
	ArrowUpIcon,
	BookIcon,
	BookTextIcon,
	BrainIcon,
	ComponentIcon,
	CornerDownLeftIcon,
	type LucideIcon,
	MapIcon,
	Search,
} from "lucide-react"
import { Fragment, startTransition, useDeferredValue, useState } from "react"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import {
	Command,
	CommandCollection,
	CommandDialog,
	CommandDialogPopup,
	CommandDialogTrigger,
	CommandEmpty,
	CommandFooter,
	CommandGroup,
	CommandGroupLabel,
	CommandInput,
	CommandItem,
	CommandList,
	CommandPanel,
	CommandSeparator,
} from "@/components/ui/command"

const SEARCH_ICONS = {
	BookText: BookTextIcon,
	Book: BookIcon,
	Brain: BrainIcon,
	Component: ComponentIcon,
	Map: MapIcon,
} as const satisfies Record<string, LucideIcon>

export interface SearchItem {
	value: string
	icon?: keyof typeof SEARCH_ICONS
	items: {
		value: keyof FileRoutesByTo
		label: string
	}[]
}

const searchItemsQueryOptions = queryOptions({
	queryKey: ["search-items"],
	queryFn: async (): Promise<SearchItem[]> => {
		const { getSearchItems } = await import("../utils/search-items")

		return getSearchItems()
	},
	networkMode: "always",
	staleTime: Infinity,
	gcTime: Infinity,
})

const NO_SEARCH_ITEMS: SearchItem[] = []

const getEmptyMessage = Match.type<{ isPending: boolean; isError: boolean }>().pipe(
	Match.when({ isPending: true }, () => "Loading…"),
	Match.when({ isError: true }, () => "Search failed to load."),
	Match.orElse(() => "No results found."),
)

export function SearchBarInput() {
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const [open, setOpen] = useState(false)
	const [query, setQuery] = useState("")

	const {
		data: searchItems = NO_SEARCH_ITEMS,
		isPending,
		isError,
	} = useQuery({
		...searchItemsQueryOptions,
		enabled: open,
	})

	/*
	 * Rendering every result takes long enough on a phone to hold the dialog back. So the results
	 * render in the background once they load, and the dialog stays mounted when closed: the first
	 * open shows "Loading…" while they fill in, and every later open is instant.
	 */
	const listItems = useDeferredValue(searchItems)
	const isFilling = listItems !== searchItems

	const preloadSearchItems = () => void queryClient.prefetchQuery(searchItemsQueryOptions)

	useHotkey("Mod+K", () => setOpen(prev => !prev))

	const onClickHandler = (url: keyof FileRoutesByTo) => {
		setOpen(false)
		// Closing from here doesn't report a finished close, so the search is cleared here too.
		startTransition(() => setQuery(""))
		void navigate({ to: url })
	}

	return (
		<CommandDialog
			open={open}
			onOpenChange={setOpen}
			// Each open starts with an empty search. Cleared once the dialog is out of sight, in the
			// background, since showing every result again is the slow part.
			onOpenChangeComplete={isOpen => {
				if (!isOpen) startTransition(() => setQuery(""))
			}}
		>
			<CommandDialogTrigger
				render={<Button variant="outline" size="sm" />}
				className={cn("relative gap-x-2 rounded-sm text-xs text-muted-foreground")}
				onPointerEnter={preloadSearchItems}
				onFocus={preloadSearchItems}
			>
				<Search className="size-5" />
				<span className="mr-auto text-sm">Search</span>
				{/* Phones have no keyboard to press it with. */}
				<Shortcut shortcut="Mod+K" size="sm" className="pointer-coarse:hidden" />
			</CommandDialogTrigger>
			<CommandDialogPopup keepMounted>
				<Command items={listItems} value={query} onValueChange={setQuery}>
					<CommandInput placeholder="Search quests, relics, zombies, maps" enterKeyHint="search" />
					{/* One height for loading, results, and no results, so the footer never moves while typing. */}
					{/* On touch the footer is hidden, so the panel takes the rounded bottom it gets when there's no footer. */}
					<CommandPanel className="h-81.25 pointer-coarse:-mb-px pointer-coarse:rounded-b-2xl pointer-coarse:[clip-path:inset(0_1px_1px_1px_round_0_0_calc(var(--radius-2xl)-1px)_calc(var(--radius-2xl)-1px))]">
						<CommandEmpty>
							{getEmptyMessage({ isPending: isPending || isFilling, isError })}
						</CommandEmpty>
						<CommandList>
							{(group: SearchItem, index: number) => (
								<Fragment key={group.value}>
									<CommandGroup items={group.items}>
										<CommandGroupLabel>{group.value}</CommandGroupLabel>
										<CommandCollection>
											{(item: SearchItem["items"][number]) => {
												const Icon =
													Predicate.isNotNullish(group.icon) && Predicate.isTruthy(group.icon)
														? SEARCH_ICONS[group.icon]
														: null

												return (
													<CommandItem
														key={item.value}
														value={item.value}
														onClick={() => onClickHandler(item.value)}
														className="flex items-center gap-2"
													>
														{Icon && <Icon className="size-4 shrink-0 text-muted-foreground" />}
														{item.label}
													</CommandItem>
												)
											}}
										</CommandCollection>
									</CommandGroup>
									{index < listItems.length - 1 && <CommandSeparator />}
								</Fragment>
							)}
						</CommandList>
					</CommandPanel>
					<CommandFooter className="pointer-coarse:hidden">
						<div className="flex items-center gap-4">
							<div className="flex items-center gap-2">
								<Shortcut size="sm" variant="outline">
									<ArrowDownIcon />
									<ArrowUpIcon />
								</Shortcut>
								<span>Navigate</span>
							</div>
							<div className="flex items-center gap-2">
								<Shortcut size="sm" variant="outline">
									<CornerDownLeftIcon />
								</Shortcut>
								<span>Open</span>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<Shortcut shortcut="Escape" size="sm" variant="outline" />
							<span>Close</span>
						</div>
					</CommandFooter>
				</Command>
			</CommandDialogPopup>
		</CommandDialog>
	)
}
