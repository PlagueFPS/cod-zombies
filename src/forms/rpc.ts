import { Schema } from "effect"
import { Rpc, RpcGroup } from "effect/rpc"
import { ContactFormSchema, FeedbackFormSchema, NewsletterFormSchema } from "@/forms/schemas"

export const FORMS_RPC_PATH = "/api/forms/rpc"

export const FormResult = Schema.Struct({ success: Schema.Boolean, message: Schema.String })

export type FormResult = typeof FormResult.Type

export class FormsRpcs extends RpcGroup.make(
	Rpc.make("feedback", { payload: FeedbackFormSchema, success: FormResult }),
	Rpc.make("contact", { payload: ContactFormSchema, success: FormResult }),
	Rpc.make("subscribe", { payload: NewsletterFormSchema, success: FormResult }),
	Rpc.make("unsubscribe", { payload: NewsletterFormSchema, success: FormResult }),
) {}
