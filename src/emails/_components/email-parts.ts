import { Array as Arr, pipe, Predicate, String as Str } from "effect"
import { emailColors as colors, emailFontFamily } from "@/emails/_components/email-theme"
import { nowDate } from "@/utils/system-time"

/** A piece of an email, as the markup most clients show and the plain text the rest fall back to. */
export interface EmailPart {
	readonly html: string
	readonly text: string
}

/** Text that flows in a line. A plain string is escaped for the markup. */
type Inline = string | EmailPart

const escapeHtml = (value: string) =>
	pipe(
		value,
		Str.replaceAll("&", "&amp;"),
		Str.replaceAll("<", "&lt;"),
		Str.replaceAll(">", "&gt;"),
		Str.replaceAll('"', "&quot;"),
		Str.replaceAll("'", "&#x27;"),
	)

const inline = (content: ReadonlyArray<Inline>): EmailPart => ({
	html: Arr.join(
		Arr.map(content, part => (Predicate.isString(part) ? escapeHtml(part) : part.html)),
		"",
	),
	text: Arr.join(
		Arr.map(content, part => (Predicate.isString(part) ? part : part.text)),
		"",
	),
})

/** Stacks parts, with a blank line between them in the plain text. */
const stack = (parts: ReadonlyArray<EmailPart>): EmailPart => ({
	html: Arr.join(
		Arr.map(parts, part => part.html),
		"",
	),
	text: Arr.join(
		Arr.filter(
			Arr.map(parts, part => part.text),
			Str.isNonEmpty,
		),
		"\n\n",
	),
})

/** Plain text marks a heading with capitals and one more blank line above it. */
const headingText = (text: string) => `\n${Str.toUpperCase(text)}`

const px = (value: number) => (value === 0 ? "0" : `${value}px`)

const TABLE = `border="0" cellpadding="0" cellspacing="0" role="presentation"`

/** Outlook ignores padding and margins on a `div`, so every box is a table. */
const box = (style: string, html: string) =>
	`<table align="center" width="100%" ${TABLE} style="${style}"><tbody><tr><td>${html}</td></tr></tbody></table>`

export const Strong = (text: string, color?: string): EmailPart => ({
	html: Predicate.isUndefined(color)
		? `<strong>${escapeHtml(text)}</strong>`
		: `<strong style="color:${color}">${escapeHtml(text)}</strong>`,
	text,
})

export const Link = (href: string, label: string): EmailPart => ({
	html: `<a href="${escapeHtml(href)}" style="color:${colors.accent};text-decoration-line:underline" target="_blank">${escapeHtml(label)}</a>`,
	text: href === `mailto:${label}` ? label : `${label} ${href}`,
})

interface ParagraphOptions {
	/** Pixels below the paragraph. */
	readonly after: number
	/** The fine print under a button. */
	readonly small?: boolean
	readonly color?: string | undefined
	/** Set for a long address, which has no spaces to wrap at. */
	readonly breakAnywhere?: boolean
}

export const Paragraph = (
	content: ReadonlyArray<Inline>,
	{ after, small = false, color, breakAnywhere = false }: ParagraphOptions,
): EmailPart => {
	const { html, text } = inline(content)

	const style = [
		small ? "font-size:14px;line-height:20px" : "font-size:16px;line-height:24px",
		Predicate.isNotUndefined(color) && `color:${color}`,
		`margin-bottom:${px(after)}`,
		breakAnywhere && "word-break:break-all",
		"margin-top:16px",
	]

	return {
		html: `<p style="${Arr.join(Arr.filter(style, Predicate.isString), ";")}">${html}</p>`,
		text,
	}
}

/** A paragraph of the email's main text. */
export const BodyText = (content: ReadonlyArray<Inline>, after: number) =>
	Paragraph(content, { after, color: colors.body })

/** The email's main heading. A confirmation email gives it more room. */
export const Title = (title: string, { roomy = false } = {}): EmailPart => {
	const margins = roomy ? "margin-bottom:32px;margin-top:32px" : "margin-top:0;margin-bottom:24px"

	return {
		html: `<h1 style="color:${colors.ink};margin-right:0;margin-left:0;${margins};text-align:center;font-size:24px;line-height:32px;font-weight:700">${escapeHtml(title)}</h1>`,
		text: headingText(title),
	}
}

/** Padding on a link needs these hidden spaces in Outlook for Windows. */
const OUTLOOK_PADDING = {
	before: `<span><!--[if mso]><i style="mso-font-width:400%;mso-text-raise:18" hidden>&#8202;&#8202;&#8202;</i><![endif]--></span>`,
	after: `<span><!--[if mso]><i style="mso-font-width:400%" hidden>&#8202;&#8202;&#8202;&#8203;</i><![endif]--></span>`,
}

export const Button = (
	href: string,
	label: string,
	{ roomy = false }: { readonly roomy?: boolean } = {},
): EmailPart => ({
	html: box(
		`margin-bottom:32px;${roomy ? "margin-top:32px;" : ""}text-align:center`,
		`<a href="${escapeHtml(href)}" style="line-height:24px;text-decoration:none;display:inline-block;max-width:100%;mso-padding-alt:0px;box-sizing:border-box;border-radius:10px;background-color:${colors.primary};padding-right:24px;padding-left:24px;padding-bottom:12px;padding-top:12px;text-align:center;font-size:16px;font-weight:700;color:rgb(255,255,255);text-decoration-line:none" target="_blank">${OUTLOOK_PADDING.before}<span style="max-width:100%;display:inline-block;line-height:120%;mso-padding-alt:0px;mso-text-raise:9px">${escapeHtml(label)}</span>${OUTLOOK_PADDING.after}</a>`,
	),
	text: `${label} ${href}`,
})

const wideImage = (src: string, alt: string) =>
	`<img alt="${escapeHtml(alt)}" height="294" src="${escapeHtml(src)}" style="display:block;outline:none;border:none;text-decoration:none;margin-right:auto;margin-left:auto;height:auto;width:100%;border-radius:10px" width="560"/>`

/** The guide's link preview card, across the whole email. */
export const PreviewImage = (src: string, alt: string): EmailPart => ({
	html: box("margin-bottom:24px", wideImage(src, alt)),
	text: "",
})

interface GuideLinkOptions {
	readonly href: string
	readonly label: string
	readonly image: string
	readonly alt: string
}

/** A linked heading over a linked preview card, for an email that announces several guides. */
export const GuideLink = ({ href, label, image, alt }: GuideLinkOptions): EmailPart => {
	const link = Link(href, label)

	return {
		html: box(
			"margin-bottom:24px",
			`<h2 style="color:${colors.ink};margin:0;margin-bottom:12px;text-align:center;font-size:18px;line-height:28px;font-weight:700">${link.html}</h2><a href="${escapeHtml(href)}" style="color:#067df7;text-decoration-line:none" target="_blank">${wideImage(image, alt)}</a>`,
		),
		text: `${headingText(label)} ${href}`,
	}
}

/** What the guide is about, on a tinted card with an accent edge. */
export const Callout = (title: string, description: string): EmailPart => ({
	html: box(
		`background-color:${colors.highlight};margin-bottom:24px;border-radius:10px`,
		`<table align="center" width="100%" ${TABLE}><tbody style="width:100%"><tr style="width:100%"><td style="background-color:${colors.primary};width:4px;vertical-align:top"> </td><td style="padding-right:16px;padding-left:16px;padding-bottom:16px;padding-top:16px"><h2 style="color:${colors.ink};margin:0;margin-bottom:8px;font-size:20px;line-height:28px;font-weight:700">${escapeHtml(title)}</h2><p style="font-size:16px;line-height:24px;color:${colors.body};margin:0;margin-top:0;margin-bottom:0;margin-left:0;margin-right:0">${escapeHtml(description)}</p></td></tr></tbody></table>`,
	),
	text: `${headingText(title)}\n\n${description}`,
})

export const BulletList = (heading: string, items: ReadonlyArray<string>): EmailPart => ({
	html: box(
		`background-color:${colors.canvas};margin-bottom:24px;border-radius:10px;padding-right:16px;padding-left:16px;padding-bottom:16px;padding-top:16px`,
		`<h2 style="color:${colors.ink};margin:0;margin-bottom:16px;font-size:16px;line-height:24px;font-weight:600">${escapeHtml(heading)}</h2><ul style="margin:0;list-style-type:disc;padding-left:24px">${Arr.join(
			Arr.map(
				items,
				item =>
					`<li style="color:${colors.body};margin-bottom:8px;font-size:16px;line-height:24px">${escapeHtml(item)}</li>`,
			),
			"",
		)}</ul>`,
	),
	text: `${headingText(heading)}\n\n${Arr.join(
		Arr.map(items, item => ` * ${item}`),
		"\n",
	)}`,
})

/** The longest preview an inbox shows after the subject. */
const PREVIEW_LENGTH = 150

/** Blank characters that push the email's first words out of a short preview. */
const PREVIEW_PADDING = " ‌​‍‎‏﻿"

const inboxPreview = (preview: string) => {
	const shown = Str.slice(0, PREVIEW_LENGTH)(preview)
	const missing = PREVIEW_LENGTH - shown.length

	return `<div style="display:none;overflow:hidden;line-height:1px;opacity:0;max-height:0;max-width:0" lang="en" dir="ltr">${escapeHtml(shown)}${missing > 0 ? `<div>${Str.repeat(missing)(PREVIEW_PADDING)}</div>` : ""}</div>`
}

const masthead = (serverUrl: string): EmailPart => ({
	html: `${box(
		"text-align:center",
		`<img alt="" height="32" src="${escapeHtml(serverUrl)}/logo.png" style="display:block;outline:none;border:none;text-decoration:none;margin-right:auto;margin-left:auto" width="32"/><p style="font-size:20px;line-height:28px;color:${colors.ink};margin:0;margin-top:12px;font-weight:700;margin-bottom:0;margin-left:0;margin-right:0">Call of Duty: <span style="color:${colors.accent}">Zombies Guides</span></p>`,
	)}<hr style="width:100%;border:none;border-top:1px solid #eaeaea;border-color:${colors.line};margin-bottom:24px;margin-top:24px;border-top-style:solid;border-top-width:1px;border-style:solid"/>`,
	text: `Call of Duty: Zombies Guides\n\n${Str.repeat(40)("-")}`,
})

const footer = (serverUrl: string, unsubscribeUrl: string | undefined): EmailPart => {
	const copyright = `© ${nowDate().getFullYear()} Call of Duty: Zombies Guides. All rights reserved.`

	const notice = inline(
		Predicate.isUndefined(unsubscribeUrl)
			? [copyright]
			: [
					`${copyright} You're receiving this email because you opted-in via our website. You may `,
					Link(unsubscribeUrl, "unsubscribe from the newsletter"),
					" at any point you choose.",
				],
	)

	const policy = Link(`${serverUrl}/privacy-policy`, "Privacy Policy")

	return {
		html: box(
			`border-color:${colors.line};margin-top:32px;border-top-style:solid;border-top-width:1px;border-style:solid;padding-top:24px;text-align:center`,
			`<p style="font-size:14px;line-height:20px;color:${colors.muted};margin:0;margin-top:0;margin-bottom:0;margin-left:0;margin-right:0">${notice.html}</p><p style="font-size:14px;line-height:20px;margin-top:12px;margin-bottom:0">${policy.html}</p>`,
		),
		text: `${notice.text}\n\n${policy.text}`,
	}
}

interface EmailOptions {
	readonly title: string
	/** What an inbox shows after the subject. */
	readonly preview: string
	readonly serverUrl: string
	/** Set on newsletters. A confirmation email goes to one person who asked for it. */
	readonly unsubscribeUrl?: string
	readonly parts: ReadonlyArray<EmailPart>
}

/** A whole email: the site's header, the given parts, and the footer. */
export const Email = ({
	title,
	preview,
	serverUrl,
	unsubscribeUrl,
	parts,
}: EmailOptions): EmailPart => {
	const { html, text } = stack([masthead(serverUrl), ...parts, footer(serverUrl, unsubscribeUrl)])

	return {
		html: `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd"><html dir="ltr" lang="en"><head><meta content="text/html; charset=UTF-8" http-equiv="Content-Type"/><meta name="x-apple-disable-message-reformatting"/><title>${escapeHtml(title)}</title></head><body lang="en" dir="ltr" style="background-color:${colors.canvas};padding-top:0;padding-bottom:0"><table border="0" width="100%" cellpadding="0" cellspacing="0" role="presentation" align="center"><tbody><tr><td style="background-color:${colors.canvas};padding-bottom:40px;padding-top:40px;font-family:${emailFontFamily}">${inboxPreview(preview)}<table align="center" width="100%" lang="en" dir="ltr" ${TABLE} style="max-width:600px;background-color:${colors.card};margin-right:auto;margin-left:auto;border-radius:10px;padding-right:20px;padding-left:20px;padding-bottom:20px;padding-top:20px"><tbody><tr style="width:100%"><td>${html}</td></tr></tbody></table></td></tr></tbody></table></body></html>`,
		text,
	}
}
