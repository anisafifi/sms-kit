# SMS Kit - Multi-Provider SMS Sender

An easy-to-use SMS sender with a unified API for multiple providers. This kit focuses on a clean, dependency-free core and lets you plug provider credentials via config or environment variables.

## Installation

```sh
npm install sms-kit
# or
bun add sms-kit
```

## Importing the Module

```ts
import { sendSms } from "sms-kit";
```

## Usage

You can send SMS messages by calling the `sendSms` function with a `provider` and `message` object.

### **`sendSms` function**

```typescript
sendSms({
  provider: "twilio", // Choose a provider id
  message: {
    to: ["+8801712345678"], // Recipients in international format
    message: "Hello from sms-kit!",
    senderId: "MyBrand", // Optional override
  },
  config: {
    accountSid: "your_twilio_sid",
    authToken: "your_twilio_token",
    from: "+15005550006",
  },
});
```

### Example:

```typescript
import { sendSms } from "sms-kit";

// Send an SMS message
sendSms({
  provider: "smsto",
  message: {
    to: ["+8801712345678"],
    message: "Hello from sms-kit!",
  },
  config: {
    apiKey: "your_smsto_key",
    senderId: "MyBrand",
  },
}).then((response) => {
  console.log("SMS Response:", response);
});
```

## Tree Shaking

`sendSms` picks a provider by id, so it bundles all of them. To bundle only the one you use:

```ts
import { createSmsClient } from "sms-kit";
import { twilio } from "sms-kit/twilio";

const sms = createSmsClient({ adapter: twilio });
await sms.send({ to: ["+8801712345678"], message: "Hello" });
```

## Edge Runtimes

The package uses only web-standard APIs. Pass your runtime's env as `env`:

```ts
import { createSmsClient } from "sms-kit";
import { twilio } from "sms-kit/twilio";

// Cloudflare Workers
export default {
  async fetch(request: Request, env: Record<string, unknown>) {
    const sms = createSmsClient({ adapter: twilio, env });
    return Response.json(await sms.send({ to: ["+8801712345678"], message: "Hello" }));
  },
};
```

### Where values come from

Each value is taken from the first place that has it:

1. `config`
2. `env` (if you pass an array, in array order)
3. The runtime: `process.env`, `Bun.env`, `Netlify.env`, then `Deno.env`

Empty strings count as unset. `env` works with both `createSmsClient` and `sendSms`.

| Runtime | What to pass |
| --- | --- |
| Node, Bun, Deno, Netlify, AWS Lambda | nothing |
| Cloudflare Workers | the handler's `env` |
| Hono | `c.env` |
| Vite, Astro | `import.meta.env` |
| SvelteKit | `env` from `$env/dynamic/private` |
| Fastly Compute | `env` from `fastly:env` |
| Anything else | an object, a `(key) => value` function, or anything with `get(key)` |

```ts
// Layer several sources; the first match wins.
createSmsClient({ adapter: twilio, env: [tenantSettings, env] });
```

Values that the tenant source lacks are still taken from later sources and the runtime.

Secret stores with async reads are not read automatically. Await them and pass the result:

```ts
createSmsClient({
  adapter: twilio,
  env: [{ TWILIO_AUTH_TOKEN: await env.TWILIO_TOKEN.get() }, env],
});
```

> `messagebird`, `smsto`, `textlocal` and `bulksms` are scaffolds: they check credentials but do not send yet.

## Environment Variables

Each provider uses its own environment variables. Provide them in your runtime or a `.env` file (loaded by your app). Examples:

```env
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_FROM=+15005550006

MESSAGEBIRD_API_KEY=your_messagebird_key
MESSAGEBIRD_ORIGINATOR=MyBrand

SMSTO_API_KEY=your_smsto_key
SMSTO_SENDER_ID=MyBrand

TEXTLOCAL_API_KEY=your_textlocal_key
TEXTLOCAL_SENDER=MyBrand

BULKSMS_TOKEN_ID=your_bulksms_token_id
BULKSMS_TOKEN_SECRET=your_bulksms_token_secret

MIMSMS_USERNAME=you@example.com
MIMSMS_API_KEY=your_mimsms_key
MIMSMS_SENDER_NAME=MyBrand
MIMSMS_TRANSACTION_TYPE=T
MIMSMS_CAMPAIGN_ID=

SMSNETBD_API_KEY=your_smsnetbd_key
SMSNETBD_SENDER_ID=MyBrand
SMSNETBD_SCHEDULE=2021-10-13 16:00:52
SMSNETBD_CONTENT_ID=

BULKSMSBD_API_KEY=your_bulksmsbd_key
BULKSMSBD_SENDER_ID=MyBrand

AUTOMAS_API_KEY=your_automas_key
AUTOMAS_SENDER_ID=AUTOMAS
AUTOMAS_API_BASE_URL=https://api.automas.sms.com
```

## Error Handling

The `sendSms` function will return an object with the following structure:

```typescript
{
  success: boolean;
  provider: "twilio" | "messagebird" | "smsto" | "textlocal" | "bulksms" | "mimsms" | "smsnetbd" | "bulksmsbd" | "automas" | "unknown";
  data?: unknown;
  error?: string;
  statusCode?: number;
}
```

- `success`: `true` if the SMS was successfully sent, `false` otherwise.
- `data`: The response data from the SMS provider if the request was successful.
- `error`: A string describing the error message if the request failed.

### Example of error response:
```typescript
{
  success: false,
  error: "Failed to send SMS. Status: 500"
}
```

## Providers

Current provider ids:

- `twilio`
- `messagebird`
- `smsto`
- `textlocal`
- `bulksms`
- `mimsms`
- `smsnetbd`
- `bulksmsbd`
- `automas`

## Provider Examples

```typescript
import { sendSms } from "sms-kit";

// Twilio
await sendSms({
  provider: "twilio",
  message: {
    to: ["+15005550006"],
    message: "Twilio test message",
  },
  config: {
    accountSid: "your_twilio_sid",
    authToken: "your_twilio_token",
    from: "+15005550006",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// MessageBird
await sendSms({
  provider: "messagebird",
  message: {
    to: ["+8801712345678"],
    message: "MessageBird test message",
  },
  config: {
    accessKey: "your_messagebird_key",
    originator: "MyBrand",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// SMS.to
await sendSms({
  provider: "smsto",
  message: {
    to: ["+8801712345678"],
    message: "SMS.to test message",
  },
  config: {
    apiKey: "your_smsto_key",
    senderId: "MyBrand",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// Textlocal
await sendSms({
  provider: "textlocal",
  message: {
    to: ["+447000000000"],
    message: "Textlocal test message",
  },
  config: {
    apiKey: "your_textlocal_key",
    sender: "MyBrand",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// BulkSMS
await sendSms({
  provider: "bulksms",
  message: {
    to: ["+447000000000"],
    message: "BulkSMS test message",
  },
  config: {
    tokenId: "your_bulksms_token_id",
    tokenSecret: "your_bulksms_token_secret",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// MiMSMS
await sendSms({
  provider: "mimsms",
  message: {
    to: ["88018XXXXXXXX"],
    message: "MiMSMS test message",
    senderId: "MiM SMS",
  },
  config: {
    username: "you@example.com",
    apiKey: "your_mimsms_key",
    transactionType: "T",
    campaignId: null,
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// sms.net.bd (Alpha SMS)
await sendSms({
  provider: "smsnetbd",
  message: {
    to: ["8801800000000", "8801700000000"],
    message: "sms.net.bd test message",
    senderId: "MyBrand",
  },
  config: {
    apiKey: "your_smsnetbd_key",
    schedule: "2021-10-13 16:00:52",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// BulkSMSBD
await sendSms({
  provider: "bulksmsbd",
  message: {
    to: ["88017XXXXXXXX"],
    message: "BulkSMSBD test message",
    senderId: "8809617626719",
  },
  config: {
    apiKey: "your_bulksmsbd_key",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// Automas
await sendSms({
  provider: "automas",
  message: {
    to: ["8801700000000", "8801800000000"],
    message: "Hello from Automas",
    senderId: "AUTOMAS",
  },
  config: {
    apiKey: "your_automas_key",
  },
});
```

## License

This package is open-source and available under the MIT License.