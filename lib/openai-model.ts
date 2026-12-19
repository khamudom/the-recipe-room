import type { ReasoningEffort } from "openai/resources/shared";

export const OPENAI_MODEL = "gpt-6-luna";

// Luna reasons unless this is sent, which adds delay and billed thinking tokens.
// The installed SDK types predate "none", but the API accepts it and the client
// forwards the request body unchanged.
export const OPENAI_REASONING_EFFORT = "none" as ReasoningEffort;
