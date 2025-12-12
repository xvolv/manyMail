import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;
if (!apiKey) {
  console.warn(
    "[Resend] RESEND_API_KEY not set. API calls will fail until configured."
  );
}

export const resend = new Resend(apiKey);

export function buildFromAddress(fromName) {
  const domain = process.env.RESEND_FROM_DOMAIN || "no-reply@resend.dev";
  const name = (fromName && fromName.trim()) || "SmartEmailSender";
  return `${name} <${domain}>`;
}
