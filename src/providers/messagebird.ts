import type {
  MessageBirdConfig,
  ProviderAdapter,
  ProviderSendOptions,
  SmsResponse,
} from "../types";
import { createEnvReader, type EnvSource } from "../core/env";

function resolveConfig(config?: MessageBirdConfig, env?: EnvSource): MessageBirdConfig {
  const readEnv = createEnvReader(env);
  return {
    accessKey: config?.accessKey ?? readEnv("MESSAGEBIRD_API_KEY"),
    originator: config?.originator ?? readEnv("MESSAGEBIRD_ORIGINATOR"),
    apiBaseUrl: config?.apiBaseUrl ?? readEnv("MESSAGEBIRD_API_BASE_URL"),
  };
}

export const messagebird: ProviderAdapter<MessageBirdConfig> = {
  id: "messagebird",
  async send(options: ProviderSendOptions<MessageBirdConfig>): Promise<SmsResponse> {
    const config = resolveConfig(options.config, options.env);

    if (!config.accessKey) {
      return {
        success: false,
        provider: "messagebird",
        error:
          "MessageBird access key is missing. Provide accessKey or set MESSAGEBIRD_API_KEY.",
      };
    }

    return {
      success: false,
      provider: "messagebird",
      error:
        "MessageBird adapter is scaffolded. Add request details in src/providers/messagebird.ts.",
    };
  },
};
