import type { ProviderAdapter, TextlocalConfig } from "../types";
import { createEnvReader } from "../core/env";
import { SmsError } from "../core/errors";
import { missingConfig } from "../core/provider";

/**
 * Textlocal adapter. **Scaffold only: it cannot send yet.**
 *
 * Checks `TEXTLOCAL_API_KEY`, then returns `NOT_IMPLEMENTED`.
 */
export const textlocal: ProviderAdapter<TextlocalConfig> = {
  id: "textlocal",
  async send({ config, env }) {
    const readEnv = createEnvReader(env);
    if (!(config?.apiKey ?? readEnv("TEXTLOCAL_API_KEY"))) throw missingConfig("Textlocal", "apiKey", "TEXTLOCAL_API_KEY");

    throw new SmsError(
      "NOT_IMPLEMENTED",
      "Textlocal adapter is scaffolded. Add request details in src/providers/textlocal.ts."
    );
  },
};
