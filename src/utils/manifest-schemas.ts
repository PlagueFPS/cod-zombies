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

export type FileMetadata = typeof FileMetadataSchema.Type

export type LastModifiedData = typeof LastModifiedDataSchema.Type

export type OpengraphKind = keyof typeof OpengraphManifest.Encoded

export const decodeOpengraphManifest = Schema.decodeEffect(Schema.fromJsonString(OpengraphManifest))

export const encodeOpengraphManifest = Schema.encodeEffect(Schema.fromJsonString(OpengraphManifest))

export const encodeLastModifiedData = Schema.encodeEffect(
	Schema.fromJsonString(LastModifiedDataSchema),
)

export const decodeLastModifiedData = Schema.decodeEffect(
	Schema.fromJsonString(LastModifiedDataSchema),
)
