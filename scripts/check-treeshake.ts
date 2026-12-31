// Bundles a single-provider import from the built package and checks that
// no other provider ends up in the output. Run after `bun run build`.
import { rm } from "node:fs/promises";

const imports = {
  "root entry": 'import { createSmsClient, twilio } from "sms-kit";',
  "subpath entry":
    'import { createSmsClient } from "sms-kit"; import { twilio } from "sms-kit/twilio";',
};
const others = ["MIMSMS_", "AUTOMAS_", "BULKSMS", "SMSNETBD_", "SMSTO_", "TEXTLOCAL_", "MESSAGEBIRD_"];
const entry = `${process.cwd()}/.treeshake-entry.ts`;

let failed = false;
try {
  for (const [name, header] of Object.entries(imports)) {
    await Bun.write(entry, `${header} export default createSmsClient({ adapter: twilio });`);
    const { outputs } = await Bun.build({
      entrypoints: [entry],
      target: "browser",
      format: "esm",
      throw: true,
    });
    const code = await outputs[0].text();
    const leaked = [...others, "libphonenumber"].filter((marker) => code.includes(marker));
    if (leaked.length || !code.includes("TWILIO_")) {
      console.error(`${name}: tree shaking failed`, leaked);
      failed = true;
    } else {
      console.log(`${name}: ok (${code.length} bytes)`);
    }
  }
} finally {
  await rm(entry, { force: true });
}
if (failed) process.exit(1);
