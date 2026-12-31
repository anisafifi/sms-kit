import type { ProviderAdapter, SmsToConfig } from "../types";
import { createEnvReader } from "../core/env";
import { SmsError } from "../core/errors";
import { missingConfig } from "../core/provider";

export const smsto: ProviderAdapter<SmsToConfig> = {
  id: "smsto",
  async send({ config, env }) {
    const readEnv = createEnvReader(env);
    if (!(config?.apiKey ?? readEnv("SMSTO_API_KEY"))) throw missingConfig("SMS.to", "apiKey", "SMSTO_API_KEY");

    throw new SmsError(
      "NOT_IMPLEMENTED",
      "SMS.to adapter is scaffolded. Add request details in src/providers/smsto.ts."
    );
  },
};
