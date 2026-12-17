import { describe, expect, test } from "vite-plus/test"
import { isSidebarClosed } from "@/map/sidebar-state"

describe("the sidebar's cookie", () => {
	test.each([
		["sidebar_state=false", true],
		["theme=dark; sidebar_state=false", true],
		["sidebar_state=false; theme=dark", true],
		["", false],
		["sidebar_state=true", false],
		["old_sidebar_state=false", false],
		["sidebar_state=falsehood", false],
		["sidebar_state=true; sidebar_state=false", false],
	])("%j closes the sidebar: %s", (cookie, closed) => {
		expect(isSidebarClosed(cookie)).toBe(closed)
	})
})
