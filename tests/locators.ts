import { HtmlLocator } from "effect/ui/html/testing"

export const button = (name: string | RegExp) => HtmlLocator.role("button", { name })

export const status = HtmlLocator.role("status")
