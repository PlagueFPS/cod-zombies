import { Component } from "effect/ui"

/** The forms load after the page they sit on. The server renders their buttons, so nothing moves when they do. */
export const FeedbackForm = Component.lazy("FeedbackForm", () =>
	import("../forms/feedback-form").then(module => module.FeedbackForm),
)

export const ContactForm = Component.lazy("ContactForm", () =>
	import("../forms/contact-form").then(module => module.ContactForm),
)

export const SubscribeForm = Component.lazy("SubscribeForm", () =>
	import("../forms/newsletter-forms").then(module => module.SubscribeForm),
)
