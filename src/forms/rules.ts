import { String as Str } from "effect"
import { Validation } from "effect/ui"
import { EMAIL_PATTERN } from "@/utils/validation-schemas"

const invalidEmail = "Please enter a valid email address."

const emailRules = [
	Validation.Rule.maxLength(256, "Email must be shorter than 256 characters."),
	[
		(email: string) => Str.trim(email) === email,
		"Email must not contain any leading or trailing whitespace",
	],
	Validation.Rule.pattern(EMAIL_PATTERN, invalidEmail),
] as const

export const requiredEmail = { required: invalidEmail, rules: emailRules }

/** An empty field counts as no email. */
export const optionalEmail = { rules: emailRules }
