import type {
  ProviderAdapter,
  ProviderSendOptions,
  SmsResponse,
  SmsToConfig,
} from "../types";
import { createEnvReader, type EnvSource } from "../core/env";

function resolveConfig(config?: SmsToConfig, env?: EnvSource): SmsToConfig {
  const readEnv = createEnvReader(env);
  return {
    apiKey: config?.apiKey ?? readEnv("SMSTO_API_KEY"),
    senderId: config?.senderId ?? readEnv("SMSTO_SENDER_ID"),
    apiBaseUrl: config?.apiBaseUrl ?? readEnv("SMSTO_API_BASE_URL"),
  };
}

export const smsto: ProviderAdapter<SmsToConfig> = {
  id: "smsto",
  async send(options: ProviderSendOptions<SmsToConfig>): Promise<SmsResponse> {
    const config = resolveConfig(options.config, options.env);

    if (!config.apiKey) {
      return {
        success: false,
        provider: "smsto",
        error:
          "SMS.to API key is missing. Provide apiKey or set SMSTO_API_KEY.",
      };
    }

    return {
      success: false,
      provider: "smsto",
      error: "SMS.to adapter is scaffolded. Add request details in src/providers/smsto.ts.",
    };
  },
};
