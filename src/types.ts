import type { SendSettings } from "./core/dispatch";
import type { EnvSource } from "./core/env";
import type { BlockedRecipient, SmsErrorDetail } from "./core/errors";
import type { ProviderResponse, RequestFn } from "./core/transport";

/**
 * Ids accepted by `provider` and `SMS_PROVIDER`.
 *
 * `messagebird`, `smsto`, `textlocal` and `bulksms` are scaffolds that cannot send yet.
 */
export type SmsProviderId =
  | "twilio"
  | "messagebird"
  | "smsto"
  | "textlocal"
  | "bulksms"
  | "mimsms"
  | "smsnetbd"
  | "bulksmsbd"
  | "automas";

/**
 * Decides whether a recipient may be messaged. Return a reason (a string, or
 * details with a code) to block it, or `undefined` to allow it. See `allowCountries` in `sms-kit/countries`.
 *
 * @example
 * ```ts
 * import type { RecipientGuard } from "sms-kit";
 *
 * const onlyTestNumber: RecipientGuard = (number) =>
 *   number === "+8801712345678" ? undefined : "not a test number";
 * ```
 */
export type RecipientGuard = (
  number: string,
  provider: SmsProviderId
) => string | Omit<BlockedRecipient, "to"> | undefined;

/** Provider in a result. `"unknown"` when no provider could be determined. */
export type SmsResponseProvider = SmsProviderId | "unknown";

/**
 * The message to send.
 *
 * @example
 * ```ts
 * import type { SmsMessage } from "sms-kit";
 *
 * const message: SmsMessage = {
 *   to: ["+8801712345678"],
 *   message: "Your code is 123456",
 * };
 * ```
 */
export type SmsMessage = {
  /**
   * Recipient phone numbers. Use `+` and the country code.
   * Bangladeshi gateways also accept `01XXXXXXXXX`.
   */
  to: string[];
  /** Text of the SMS. Must not be blank. */
  message: string;
  /**
   * Sender name or number for this message. Overrides config and env.
   * It usually has to be approved by the provider.
   */
  senderId?: string;
};

/**
 * Twilio settings. Omitted values are read from env.
 *
 * @example
 * ```ts
 * import { createSmsClient, twilio } from "sms-kit";
 *
 * const sms = createSmsClient({
 *   adapter: twilio,
 *   config: { accountSid: "AC...", authToken: "...", from: "+15005550006" },
 * });
 * ```
 */
export type TwilioConfig = {
  /** Account SID. Required. Env: `TWILIO_ACCOUNT_SID`. */
  accountSid?: string;
  /** Auth token. Required, keep it secret. Env: `TWILIO_AUTH_TOKEN`. */
  authToken?: string;
  /** Sending number or approved sender name. Required unless `message.senderId` or `SMS_SENDER_ID` is set. Env: `TWILIO_FROM`. */
  from?: string;
  /** API base URL. Env: `TWILIO_API_BASE_URL`. Default: `https://api.twilio.com`. */
  apiBaseUrl?: string;
};

/** MessageBird settings. The adapter is a scaffold and returns `NOT_IMPLEMENTED`. */
export type MessageBirdConfig = {
  /** Access key. Env: `MESSAGEBIRD_API_KEY`. */
  accessKey?: string;
  /** Sender. Not used yet. */
  originator?: string;
  /** API base URL. Not used yet. */
  apiBaseUrl?: string;
};

/** SMS.to settings. The adapter is a scaffold and returns `NOT_IMPLEMENTED`. */
export type SmsToConfig = {
  /** API key. Env: `SMSTO_API_KEY`. */
  apiKey?: string;
  /** Sender. Not used yet. */
  senderId?: string;
  /** API base URL. Not used yet. */
  apiBaseUrl?: string;
};

/** Textlocal settings. The adapter is a scaffold and returns `NOT_IMPLEMENTED`. */
export type TextlocalConfig = {
  /** API key. Env: `TEXTLOCAL_API_KEY`. */
  apiKey?: string;
  /** Sender. Not used yet. */
  sender?: string;
  /** API base URL. Not used yet. */
  apiBaseUrl?: string;
};

/** BulkSMS settings. The adapter is a scaffold and returns `NOT_IMPLEMENTED`. */
export type BulkSmsConfig = {
  /** Token id. Env: `BULKSMS_TOKEN_ID`. */
  tokenId?: string;
  /** Token secret. Env: `BULKSMS_TOKEN_SECRET`. */
  tokenSecret?: string;
  /** API base URL. Not used yet. */
  apiBaseUrl?: string;
};

/**
 * MiMSMS settings. Omitted values are read from env.
 *
 * @example
 * ```ts
 * import { createSmsClient, mimsms } from "sms-kit";
 *
 * const sms = createSmsClient({
 *   adapter: mimsms,
 *   config: { username: "you@example.com", apiKey: "...", senderName: "MyBrand" },
 * });
 * ```
 */
export type MimSmsConfig = {
  /** Account username. Required. Env: `MIMSMS_USERNAME`. */
  username?: string;
  /** API key. Required, keep it secret. Env: `MIMSMS_API_KEY`. */
  apiKey?: string;
  /** Approved sender name. Env: `MIMSMS_SENDER_NAME`, `MIMSMS_SENDER_ID` or `SMS_SENDER_ID`. */
  senderName?: string;
  /** Used when `senderName` is not set. */
  senderId?: string;
  /** MiMSMS transaction type. Env: `MIMSMS_TRANSACTION_TYPE`. Default: `"T"`. */
  transactionType?: "T" | "P" | "D";
  /** Campaign id. Env: `MIMSMS_CAMPAIGN_ID`. */
  campaignId?: string | null;
  /** API base URL. Env: `MIMSMS_API_BASE_URL`. Default: `https://api.mimsms.com`. */
  apiBaseUrl?: string;
  /** Path used for one recipient. Env: `MIMSMS_SINGLE_ENDPOINT`. */
  singleEndpoint?: string;
  /** Path used for several recipients. Env: `MIMSMS_ONE_TO_MANY_ENDPOINT`. */
  oneToManyEndpoint?: string;
};

/**
 * sms.net.bd settings. Omitted values are read from env.
 *
 * @example
 * ```ts
 * import { createSmsClient, smsnetbd } from "sms-kit";
 *
 * const sms = createSmsClient({
 *   adapter: smsnetbd,
 *   config: { apiKey: "...", schedule: "2027-01-15 16:00:00" },
 * });
 * ```
 */
export type SmsNetBdConfig = {
  /** API key. Required, keep it secret. Env: `SMSNETBD_API_KEY`. */
  apiKey?: string;
  /** Approved sender id. Optional. Env: `SMSNETBD_SENDER_ID` or `SMS_SENDER_ID`. */
  senderId?: string;
  /** Send later, as `YYYY-MM-DD HH:mm:ss`. Env: `SMSNETBD_SCHEDULE`. */
  schedule?: string;
  /** Approved campaign content id. Env: `SMSNETBD_CONTENT_ID`. */
  contentId?: string;
  /** Full send URL. Env: `SMSNETBD_API_BASE_URL`. Default: `https://api.sms.net.bd/sendsms`. */
  apiBaseUrl?: string;
};

/**
 * BulkSMSBD settings. Omitted values are read from env.
 *
 * @example
 * ```ts
 * import { createSmsClient, bulksmsbd } from "sms-kit";
 *
 * const sms = createSmsClient({
 *   adapter: bulksmsbd,
 *   config: { apiKey: "...", senderId: "8809600000000" },
 * });
 * ```
 */
export type BulkSmsBdConfig = {
  /** API key. Required, keep it secret. Env: `BULKSMSBD_API_KEY`. */
  apiKey?: string;
  /** Approved sender id. Required unless `message.senderId` or `SMS_SENDER_ID` is set. Env: `BULKSMSBD_SENDER_ID`. */
  senderId?: string;
  /** Full send URL. Env: `BULKSMSBD_API_BASE_URL`. The default is plain HTTP: `http://bulksmsbd.net/api/smsapi`. */
  apiBaseUrl?: string;
};

/**
 * Automas settings. Omitted values are read from env.
 *
 * @example
 * ```ts
 * import { createSmsClient, automas } from "sms-kit";
 *
 * const sms = createSmsClient({
 *   adapter: automas,
 *   config: { apiKey: "..." },
 * });
 * ```
 */
export type AutomasConfig = {
  /** API key. Required, keep it secret. Env: `AUTOMAS_API_KEY`. */
  apiKey?: string;
  /** Sender id. Optional. Env: `AUTOMAS_SENDER_ID` or `SMS_SENDER_ID`. */
  senderId?: string;
  /** API base URL. Env: `AUTOMAS_API_BASE_URL`. Default: `https://api.automas.sms.com`. */
  apiBaseUrl?: string;
};

/** Maps each provider id to its config type. */
export type ProviderConfigMap = {
  /** Settings for `twilio`. */
  twilio: TwilioConfig;
  /** Settings for `messagebird`. */
  messagebird: MessageBirdConfig;
  /** Settings for `smsto`. */
  smsto: SmsToConfig;
  /** Settings for `textlocal`. */
  textlocal: TextlocalConfig;
  /** Settings for `bulksms`. */
  bulksms: BulkSmsConfig;
  /** Settings for `mimsms`. */
  mimsms: MimSmsConfig;
  /** Settings for `smsnetbd`. */
  smsnetbd: SmsNetBdConfig;
  /** Settings for `bulksmsbd`. */
  bulksmsbd: BulkSmsBdConfig;
  /** Settings for `automas`. */
  automas: AutomasConfig;
};

/**
 * Options for {@link sendSms}.
 *
 * @example
 * ```ts
 * import type { SendSmsOptions } from "sms-kit";
 *
 * const options: SendSmsOptions<"twilio"> = {
 *   provider: "twilio",
 *   message: { to: ["+8801712345678"], message: "Hello" },
 *   config: { from: "+15005550006" },
 * };
 * ```
 */
export type SendSmsOptions<TProvider extends SmsProviderId = SmsProviderId> =
  SendSettings<ProviderConfigMap[TProvider]> & {
    /** Provider to use. Default: the `SMS_PROVIDER` env value. */
    provider?: TProvider;
    /** The message to send. */
    message: SmsMessage;
  };

/**
 * Result of a send. Sending never rejects, so check `success`.
 *
 * @example
 * ```ts
 * import { createSms } from "sms-kit";
 *
 * const result = await createSms({ env }).send({ to: ["01712345678"], message: "Hi" });
 *
 * if (result.success) {
 *   console.log(result.messageId);
 * } else {
 *   console.log(result.errorDetail?.code, result.error);
 * }
 * ```
 */
export type SmsResponse = {
  /** Whether the provider accepted the message. This is not a delivery report. */
  success: boolean;
  /** Provider that handled the send. */
  provider: SmsResponseProvider;
  /** Parsed provider response. For several Twilio recipients, one entry per number. */
  data?: unknown;
  /** Human-readable reason, same as `errorDetail.message`. */
  error?: string;
  /** Error code and provider details. Set when `success` is false. */
  errorDetail?: SmsErrorDetail;
  /** HTTP status. `207` when only some Twilio recipients were accepted. */
  statusCode?: number;
  /** The provider's id for the message, when it returns one for a single request. */
  messageId?: string;
  /** Exact provider responses, one per HTTP reply. May hold account details, so keep it server-side. */
  responses?: ProviderResponse[];
};

/** What a {@link ProviderAdapter} receives. */
export type ProviderSendOptions<TConfig> = {
  /** Validated message with trimmed recipients. */
  message: SmsMessage;
  /** Settings given by the caller. */
  config?: TConfig;
  /** Env source given by the caller. Read it with {@link createEnvReader}. */
  env?: EnvSource;
  /** Use instead of `fetch` to get timeouts, logging and response capture. */
  request: RequestFn;
};

/**
 * A provider integration. Write one to add your own gateway.
 *
 * `id` must be one of {@link SmsProviderId}. Throw {@link SmsError} for failures,
 * including ones the gateway reports with HTTP 200.
 *
 * @example
 * ```ts
 * import { createSmsClient, SmsError, type ProviderAdapter } from "sms-kit";
 *
 * const gateway: ProviderAdapter<{ url: string }> = {
 *   id: "bulksms",
 *   async send({ message, config, request }) {
 *     const reply = await request(config!.url, {
 *       method: "POST",
 *       body: JSON.stringify(message),
 *     });
 *     if (!reply.ok) throw new SmsError("PROVIDER_REJECTED", reply.body);
 *     return { success: true, provider: "bulksms", data: reply.data };
 *   },
 * };
 *
 * const sms = createSmsClient({ adapter: gateway, config: { url: "https://example.com/sms" } });
 * ```
 */
export type ProviderAdapter<TConfig> = {
  /** Provider id shown in results and logs. */
  id: SmsProviderId;
  /** Performs the request and returns the result. */
  send(options: ProviderSendOptions<TConfig>): Promise<SmsResponse>;
};
