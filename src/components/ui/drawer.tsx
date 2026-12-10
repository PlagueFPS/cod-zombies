import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import { cn } from "cn"

/** A panel from the right edge that follows the finger and closes on a swipe or fling to the right. */
function Drawer(props: Omit<DrawerPrimitive.Root.Props, "swipeDirection">) {
	return <DrawerPrimitive.Root data-slot="drawer" swipeDirection="right" {...props} />
}

function DrawerTrigger(props: DrawerPrimitive.Trigger.Props) {
	return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}

function DrawerClose(props: DrawerPrimitive.Close.Props) {
	return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
	return <DrawerPrimitive.Title data-slot="drawer-title" className={className} {...props} />
}

function DrawerContent({ className, children, ...props }: DrawerPrimitive.Popup.Props) {
	return (
		<DrawerPrimitive.Portal>
			{/* Fades with the swipe, so the page shows through as the panel is pulled away. */}
			<DrawerPrimitive.Backdrop
				data-slot="drawer-backdrop"
				className="fixed inset-0 z-50 bg-black/10 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs"
			/>
			<DrawerPrimitive.Viewport
				data-slot="drawer-viewport"
				className="fixed inset-0 z-50 flex justify-end"
			>
				<DrawerPrimitive.Popup
					data-slot="drawer-content"
					className={cn(
						// The panel sits at the swipe offset; while a finger is down there is no transition, so it tracks 1:1.
						"flex h-full w-3/4 flex-col border-l bg-background text-sm shadow-lg sm:max-w-sm",
						"[transform:translateX(var(--drawer-swipe-movement-x,0px))] transition-transform duration-450 ease-drawer",
						"data-swiping:duration-0 data-swiping:select-none",
						"data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)]",
						// A fast fling closes faster; the strength scales the remaining slide.
						"data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*400ms)]",
						// Reduced motion: fade instead of slide. Dragging still follows the finger, which is direct manipulation, not animation.
						"motion-reduce:transition-opacity motion-reduce:data-ending-style:[transform:none] motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:[transform:none] motion-reduce:data-starting-style:opacity-0",
						className,
					)}
					{...props}
				>
					{children}
				</DrawerPrimitive.Popup>
			</DrawerPrimitive.Viewport>
		</DrawerPrimitive.Portal>
	)
}

export { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger }
