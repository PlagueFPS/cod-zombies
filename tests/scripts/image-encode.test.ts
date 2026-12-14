import sharp from "sharp"
import { describe, expect, it } from "vite-plus/test"
import { encodeWebp } from "@/scripts/image-optimization"

describe("encodeWebp", () => {
	it("encodes base images as webp", async () => {
		const image = sharp({
			create: { width: 100, height: 100, channels: 3, background: { r: 10, g: 20, b: 30 } },
		})

		const buffer = await encodeWebp(image)
		const meta = await sharp(buffer).metadata()
		expect(meta.format).toBe("webp")
	})
})
