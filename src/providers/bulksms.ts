import type { ProviderAdapter, BulkSmsConfig } from "../types";
import { createEnvReader } from "../core/env";
import { SmsError } from "../core/errors";
import { missingConfig } from "../core/provider";

/**
 * BulkSMS adapter. **Scaffold only: it cannot send yet.**
 *
 * Checks `BULKSMS_TOKEN_ID` and `BULKSMS_TOKEN_SECRET`, then returns `NOT_IMPLEMENTED`.
 */
export const bulksms: ProviderAdapter<BulkSmsConfig> = {
  id: "bulksms",
  async send({ config, env }) {
    const readEnv = createEnvReader(env);
    if (!(config?.tokenId ?? readEnv("BULKSMS_TOKEN_ID"))) throw missingConfig("BulkSMS", "tokenId", "BULKSMS_TOKEN_ID");
    if (!(config?.tokenSecret ?? readEnv("BULKSMS_TOKEN_SECRET"))) throw missingConfig("BulkSMS", "tokenSecret", "BULKSMS_TOKEN_SECRET");

    throw new SmsError(
      "NOT_IMPLEMENTED",
      "BulkSMS adapter is scaffolded. Add request details in src/providers/bulksms.ts."
    );
  },
};
