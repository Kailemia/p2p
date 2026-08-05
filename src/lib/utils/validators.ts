/** Input validators used across server actions + API routes. */
import { ACCEPTED_IMAGE_TYPES, MAX_SCREENSHOT_BYTES } from "@/lib/config";

/** USDT BEP20 addresses are 42-char hex starting with 0x. */
export function isValidBep20Address(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address.trim());
}

/** Loose tx-hash check (client-side only; admin verifies manually). */
export function isValidTxHash(hash: string): boolean {
  return /^[a-fA-F0-9]{10,100}$/.test(hash.trim());
}

/** A positive, finite amount up to 1,000,000. */
export function isValidAmount(amount: number): boolean {
  return (
    Number.isFinite(amount) &&
    amount > 0 &&
    amount <= 1_000_000 &&
    Math.round(amount * 1e6) / 1e6 === Math.round(amount * 1e6) / 1e6
  );
}

export interface ImageValidationResult {
  ok: boolean;
  error?: string;
}

/** Validate an uploaded screenshot file (type + size). */
export function validateImage(file: { type: string; size: number }): ImageValidationResult {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: "Only JPG, PNG or WEBP images are allowed." };
  }
  if (file.size > MAX_SCREENSHOT_BYTES) {
    return { ok: false, error: "Image is too large (max 8MB)." };
  }
  return { ok: true };
}

/** Validate a username: 3-20 chars, letters/numbers/_ only. */
export function isValidUsername(username: string): boolean {
  return /^[a-zA-Z0-9_]{3,20}$/.test(username.trim());
}
