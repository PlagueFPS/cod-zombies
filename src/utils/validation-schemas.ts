import { Schema } from "effect"

export class OpengraphManifest extends Schema.Class<
	OpengraphManifest,
	{ readonly brand: unique symbol }
>("OpengraphManifest")({
	"main-quests": Schema.Record(Schema.String, Schema.Int),
	"side-quests": Schema.Record(Schema.String, Schema.Int),
	zombies: Schema.Record(Schema.String, Schema.Int),
	relics: Schema.Record(Schema.String, Schema.Int),
}) {}

const FileMetadataSchema = Schema.Struct({
	lastModified: Schema.Int.annotate({ description: "Epoch timestamp of the last modification" }),
	lastModifiedFormatted: Schema.String.annotate({
		description: "Human-readable formatted date of the last modification",
	}),
})

const LastModifiedDataSchema = Schema.Struct({
	version: Schema.String,
	generated: Schema.String,
	files: Schema.Record(Schema.String, FileMetadataSchema),
})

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

const isValidInt = Schema.isBetween({ minimum: 0, maximum: 99 })

const TerminusCodeSchema = Schema.Struct({
	x: Schema.FiniteFromString.pipe(Schema.check(Schema.isInt(), isValidInt)),
	y: Schema.FiniteFromString.pipe(Schema.check(Schema.isInt(), isValidInt)),
	z: Schema.FiniteFromString.pipe(Schema.check(Schema.isInt(), isValidInt)),
})

export type TFeedbackForm = typeof FeedbackFormSchema.Type

export type FileMetadata = typeof FileMetadataSchema.Type

export type LastModifiedData = typeof LastModifiedDataSchema.Type

export type OpengraphKind = keyof typeof OpengraphManifest.Encoded

export const decodeTerminusCode = Schema.decodeUnknownExit(TerminusCodeSchema)

export const decodeOpengraphManifest = Schema.decodeEffect(Schema.fromJsonString(OpengraphManifest))

export const encodeOpengraphManifest = Schema.encodeEffect(Schema.fromJsonString(OpengraphManifest))

export const encodeLastModifiedData = Schema.encodeEffect(
	Schema.fromJsonString(LastModifiedDataSchema),
)
