import type { EnvSource } from "./env";
import type { ProviderAdapter, SmsMessage, SmsResponse } from "../types";
import { dispatch } from "./dispatch";

export type SmsClientOptions<TConfig> = {
  adapter: ProviderAdapter<TConfig>;
  config?: TConfig;
  env?: EnvSource;
};

export type SmsClient = {
  send(message: SmsMessage): Promise<SmsResponse>;
};

/** Tree-shakable entry point: only the adapter you pass is bundled. */
export function createSmsClient<TConfig>(
  options: SmsClientOptions<TConfig>
): SmsClient {
  const { adapter, config, env } = options;
  return { send: (message) => dispatch(adapter, message, config, env) };
}
