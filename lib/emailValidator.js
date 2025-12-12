import isEmail from "validator/lib/isEmail.js";

export function isValidEmail(value) {
  if (!value || typeof value !== "string") return false;
  const v = value.trim();
  if (!/\S+@\S+\.\S+/.test(v)) return false; // fast path
  return isEmail(v, { allow_utf8_local_part: true, allow_ip_domain: true });
}

export function validateEmailList(list) {
  const validEmails = [];
  const invalidEmails = [];
  for (const raw of list || []) {
    const email = String(raw || "").trim();
    if (isValidEmail(email)) validEmails.push(email);
    else invalidEmails.push(email);
  }
  return { validEmails, invalidEmails };
}
