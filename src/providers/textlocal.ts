import type {
  ProviderAdapter,
  ProviderSendOptions,
  SmsResponse,
  TextlocalConfig,
} from "../types";
import { createEnvReader, type EnvSource } from "../core/env";

function resolveConfig(config?: TextlocalConfig, env?: EnvSource): TextlocalConfig {
  const readEnv = createEnvReader(env);
  return {
    apiKey: config?.apiKey ?? readEnv("TEXTLOCAL_API_KEY"),
    sender: config?.sender ?? readEnv("TEXTLOCAL_SENDER"),
    apiBaseUrl: config?.apiBaseUrl ?? readEnv("TEXTLOCAL_API_BASE_URL"),
  };
}

export const textlocal: ProviderAdapter<TextlocalConfig> = {
  id: "textlocal",
  async send(options: ProviderSendOptions<TextlocalConfig>): Promise<SmsResponse> {
    const config = resolveConfig(options.config, options.env);

    if (!config.apiKey) {
      return {
        success: false,
        provider: "textlocal",
        error:
          "Textlocal API key is missing. Provide apiKey or set TEXTLOCAL_API_KEY.",
      };
    }

    return {
      success: false,
      provider: "textlocal",
      error:
        "Textlocal adapter is scaffolded. Add request details in src/providers/textlocal.ts.",
    };
  },
};
