/**
 * Serves every email with sample data, to look at while writing one. Edits show on reload.
 *
 *   vpr email
 */
import { BunHttpServer, BunRuntime } from "@effect/platform-bun"
import { Array as Arr, Effect, Layer, Record as Rec } from "effect"
import { HttpRouter, HttpServerResponse } from "effect/http"
import { NewFeatureEmail } from "@/emails/new-feature-email"
import { PolicyUpdateEmail } from "@/emails/policy-update-email"
import { QuestReleaseEmail } from "@/emails/quest-release-email"
import { RelicReleaseEmail } from "@/emails/relic-release-email"
import { SubscribeEmail } from "@/emails/subscribe-email"
import { UnsubscribeEmail } from "@/emails/unsubscribe-email"
import { ZombieReleaseEmail } from "@/emails/zombie-release-email"
import { SITE_ORIGIN } from "@/utils/constants"

const PORT = 3300

const newsletter = {
	serverUrl: SITE_ORIGIN,
	unsubscribeUrl: `${SITE_ORIGIN}/newsletter/unsubscribe`,
}

export const emailSamples = {
	"new-feature": () => NewFeatureEmail(newsletter),
	"policy-update": () =>
		PolicyUpdateEmail({
			...newsletter,
			bullets: [
				"How the newsletter form describes the information it collects",
				"How long confirmation tokens are kept",
				"How to contact the team about your personal information",
			],
		}),
	"quest-release": () =>
		QuestReleaseEmail({
			...newsletter,
			type: "Main",
			id: "reckoning",
			title: "Reckoning",
			description:
				"Project Janus HQ teeters on the verge of collapse. Stabilize the Aether Reactors. Unleash the Sentinel Artifact. Complete the mission that began on Terminus.",
			redirectUrl: `${SITE_ORIGIN}/main-quests/black-ops-6/reckoning`,
			bullets: [
				"How to stabilize the Aether Reactors",
				"Where to find the Sentinel Artifact",
				"Recommended loadouts for the boss fight",
				"Tips to circumvent common pain points",
			],
		}),
	"relic-release": () =>
		RelicReleaseEmail({
			...newsletter,
			type: "Grim",
			id: "lawyers-pen",
			title: "Lawyer's Pen",
			description: "Mimic props have infiltrated the map.",
			redirectUrl: `${SITE_ORIGIN}/relics/black-ops-7/lawyers-pen`,
			bullets: [
				"Requirements, including the main quest, Cursed, and round 20",
				"Where to light the three red candles",
				"How the trial portal opens at Vandorn Farm",
				"What to expect from the shock mimic trial",
			],
		}),
	subscribe: () =>
		SubscribeEmail({
			serverUrl: SITE_ORIGIN,
			subscribeUrl: `${SITE_ORIGIN}/api/newsletter/subscribe?token=preview-token`,
		}),
	unsubscribe: () =>
		UnsubscribeEmail({
			serverUrl: SITE_ORIGIN,
			unsubscribeUrl: `${SITE_ORIGIN}/api/newsletter/unsubscribe?token=preview-token`,
		}),
	"zombie-release": () =>
		ZombieReleaseEmail({
			...newsletter,
			type: "Boss",
			id: "avogadro",
			title: "Avogadro",
			description:
				"The Avogadro is a boss zombie appearing on the maps Tranzit & Alpha Omega, also known as Cornelius Pernell the leader of Broken Arrow.",
			redirectUrl: `${SITE_ORIGIN}/bestiary/avogadro`,
		}),
}

const index = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Emails</title><h1>Emails</h1><ul>${Arr.join(
	Arr.map(
		Rec.keys(emailSamples),
		name => `<li><a href="/${name}">${name}</a> · <a href="/${name}.txt">plain text</a></li>`,
	),
	"",
)}</ul>`

const PreviewRoutes = Layer.mergeAll(
	HttpRouter.add("GET", "/", HttpServerResponse.html(index)),
	...Arr.flatMap(Rec.toEntries(emailSamples), ([name, sample]) => [
		HttpRouter.add(
			"GET",
			`/${name}`,
			Effect.sync(() => HttpServerResponse.html(sample().html)),
		),
		HttpRouter.add(
			"GET",
			`/${name}.txt`,
			Effect.sync(() => HttpServerResponse.text(sample().text)),
		),
	]),
)

if (import.meta.main) {
	HttpRouter.serve(PreviewRoutes).pipe(
		Layer.provide(BunHttpServer.layer({ port: PORT })),
		Layer.launch,
		BunRuntime.runMain,
	)
}
