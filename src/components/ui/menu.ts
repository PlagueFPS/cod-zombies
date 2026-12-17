import type { Styled } from "@/types/ui"
import type { Scope } from "effect"
import { cn } from "cn"
import { Array as Arr, Predicate, Schema, Struct } from "effect"
import { Html } from "effect/ui/html"
import { Menu as MenuPrimitive, MenuEvents, MenuProps } from "effect/ui/kit"

/** The kit's menu, which remembers for itself whether it is open. */
const SelfOpeningMenu = Html.component({
	name: "Menu",
	props: Schema.Struct(Struct.omit(MenuProps.fields, ["open"])),
	model: Schema.Struct({ open: Schema.Boolean }),
	message: MenuEvents,
	restore: false,
}).make({
	init: () => ({ open: false }),
	update: ($, event) => {
		if (Predicate.isTagged(event, "RequestedOpen")) return $.evolve({ open: true })

		return Predicate.isTagged(event, "RequestedClose") ? $.evolve({ open: false }) : $.model
	},
	parts: (p, { open }) =>
		p.child(MenuPrimitive, {
			props: { ...p.props, open },
			onEmit: event => event,
			parts: menu => menu,
		}),
})

/** The box a menu, select or combobox opens, with its entry and exit. */
export const menuPopupClass = cn(
	"z-50 origin-(--transform-origin) rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 ease-out data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
)

interface MenuLink {
	readonly href: string
	readonly title: string
}

interface LinkMenuOptions<M> extends Styled {
	readonly trigger: Html.Element<M, Scope.Scope, any, any, "button">
	readonly links: ReadonlyArray<MenuLink>
}

export const LinkMenu = <M>(
	h: Html.H<M>,
	{ trigger, links, class: className }: LinkMenuOptions<M>,
) =>
	SelfOpeningMenu(h, {
		props: {
			items: Arr.map(links, ({ href, title }) => ({ value: href, label: title })),
			align: "start",
			side: "bottom",
			sideOffset: 4,
		},
		view: menu =>
			h.div.class(cn("contents")).children(
				menu.trigger({ element: trigger }),
				menu.positioner(h.div.class(cn("isolate z-50 popup-layer outline-none"))).children(
					menu
						.popup(
							h.div.class(
								cn(
									menuPopupClass,
									"max-h-(--available-height) w-(--anchor-width) min-w-32 overflow-x-hidden overflow-y-auto p-1 outline-none data-closed:overflow-hidden",
									className,
								),
							),
						)
						.children(
							...Arr.map(links, ({ href, title }) =>
								menu
									.linkItem({
										element: h.a
											.key(href)
											.attr("href", href)
											.class(
												cn(
													"relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground",
												),
											),
										value: href,
										closeOnClick: true,
									})
									.children(title),
							),
						),
				),
			),
	})
