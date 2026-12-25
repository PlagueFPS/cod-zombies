import type { TipViews } from "@/guides/tips"
import type { Scope } from "effect"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Markdown } from "effect/ui/html"
import { tipKey } from "@/guides/guide"
import { GuideInlineIslands, type TipName } from "@/guides/vocabulary"

export const inlineIslands = <M>(
	h: Html.H<M>,
	Tip: TipViews<M>["Tip"],
): Markdown.Islands<M, Scope.Scope> => {
	const tip =
		(name: TipName) =>
		(
			_: Html.H<M>,
			{ id, game }: { readonly id: string; readonly game?: string },
			_content: Markdown.InlineContent<M>,
			place: number,
		) =>
			Tip(tipKey(name, id, game), String(place))

	return Markdown.islandsFor(GuideInlineIslands, {
		AmmoMod: tip("AmmoMod"),
		Augment: tip("Augment"),
		Elixir: tip("Elixir"),
		FateAndFortuneCard: tip("FateAndFortuneCard"),
		FieldUpgrade: tip("FieldUpgrade"),
		Gobblegum: tip("Gobblegum"),
		Perk: tip("Perk"),
		WeaponBuild: tip("WeaponBuild"),
		Zombie: tip("Zombie"),
		PerkList: (_, _attributes, content: Markdown.InlineContent<M>) =>
			h.div.class(cn("flex flex-col items-start gap-1")).children(content),
		Sub: (_, _attributes, content: Markdown.InlineContent<M>) => h.sub.children(content),
	})
}
