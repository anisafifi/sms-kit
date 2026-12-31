import type { EnvSource } from "./env";
import type { ProviderAdapter, SmsMessage, SmsResponse } from "../types";
import { normalizeRecipients, validateMessage } from "./validation";

/** Validates, normalizes and sends. Never rejects. */
export async function dispatch<TConfig>(
  adapter: ProviderAdapter<TConfig>,
  message: SmsMessage,
  config?: TConfig,
  env?: EnvSource
): Promise<SmsResponse> {
  const validationError = validateMessage(message);
  if (validationError) {
    return { success: false, provider: adapter.id, error: validationError };
  }

  try {
    return await adapter.send({
      message: { ...message, to: normalizeRecipients(message.to) },
      config,
      env,
    });
  } catch (error) {
    return {
      success: false,
      provider: adapter.id,
      error: error instanceof Error ? error.message : "Unknown error.",
    };
  }
}
