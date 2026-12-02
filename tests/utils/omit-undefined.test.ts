import { expect, test } from "vite-plus/test"
import { omitUndefined } from "@/utils/omit-undefined"

test("drops undefined values and keeps every other value", () => {
	const result = omitUndefined({ a: 1, b: undefined, c: null, d: "", e: false, f: 0 })

	expect(result).toStrictEqual({ a: 1, c: null, d: "", e: false, f: 0 })
	expect("b" in result).toBe(false)
})
