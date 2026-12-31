import type { SmsMessage } from "../types";

export function normalizeRecipients(recipients: string[]): string[] {
  return recipients.map((recipient) => recipient.trim()).filter(Boolean);
}

export function validateMessage(message: SmsMessage): string | null {
  if (!message) {
    return "Message payload is required.";
  }

  if (!Array.isArray(message.to) || !message.to.every((to) => typeof to === "string")) {
    return "`to` must be an array of phone number strings.";
  }

  if (normalizeRecipients(message.to).length === 0) {
    return "At least one recipient is required.";
  }

  if (typeof message.message !== "string" || !message.message.trim()) {
    return "Message body is required.";
  }

  return null;
}
