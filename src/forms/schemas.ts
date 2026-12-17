import { Schema } from "effect"

export const EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/

const emailGroup = Schema.makeFilterGroup(
	[
		Schema.isMaxLength(256, { message: "Email must be shorter than 256 characters." }),
		Schema.isTrimmed({ message: "Email must not contain any leading or trailing whitespace" }),
		Schema.isPattern(EMAIL_PATTERN, {
			message: "Please enter a valid email address.",
		}),
	],
	{
		title: "email",
		description: "represents a valid email address.",
	},
)

const RequiredEmailSchema = Schema.String.pipe(Schema.check(emailGroup))

const OptionalEmailSchema = Schema.optional(
	Schema.Union([Schema.Literal(""), Schema.Undefined, RequiredEmailSchema]),
)

export const FeedbackFormSchema = Schema.Struct({
	title: Schema.NonEmptyString,
	email: OptionalEmailSchema,
	feedback: Schema.NonEmptyString.annotate({
		message: "Feedback is required.",
	}),
})

export const NewsletterFormSchema = Schema.Struct({
	email: RequiredEmailSchema,
})

export const ContactFormSchema = Schema.Struct({
	name: Schema.NonEmptyString.annotate({
		message: "Please enter your name.",
	}),
	email: RequiredEmailSchema,
	message: Schema.NonEmptyString.annotate({
		message: "Please enter a message.",
	}),
})

export type TFeedbackForm = typeof FeedbackFormSchema.Type
