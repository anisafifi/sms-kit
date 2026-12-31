import type { ProviderAdapter, MessageBirdConfig } from "../types";
import { createEnvReader } from "../core/env";
import { SmsError } from "../core/errors";
import { missingConfig } from "../core/provider";

/**
 * MessageBird adapter. **Scaffold only: it cannot send yet.**
 *
 * Checks `MESSAGEBIRD_API_KEY`, then returns `NOT_IMPLEMENTED`.
 */
export const messagebird: ProviderAdapter<MessageBirdConfig> = {
  id: "messagebird",
  async send({ config, env }) {
    const readEnv = createEnvReader(env);
    if (!(config?.accessKey ?? readEnv("MESSAGEBIRD_API_KEY"))) throw missingConfig("MessageBird", "accessKey", "MESSAGEBIRD_API_KEY");

    throw new SmsError(
      "NOT_IMPLEMENTED",
      "MessageBird adapter is scaffolded. Add request details in src/providers/messagebird.ts."
    );
  },
};
