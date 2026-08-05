/**
 * Central app configuration. Read from env vars.
 */

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "P2PGAMER";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** Platform service fee (10%). */
export const PLATFORM_FEE_RATE = Number(process.env.PLATFORM_FEE_RATE || 0.10);

/** Single deposit wallet (USDT BEP20). */
export const DEPOSIT_WALLET_ADDRESS =
  process.env.NEXT_PUBLIC_DEPOSIT_WALLET_ADDRESS || "";
export const SUPPORTED_NETWORK =
  process.env.NEXT_PUBLIC_SUPPORTED_NETWORK || "BEP20";
export const SUPPORTED_ASSET = process.env.NEXT_PUBLIC_SUPPORTED_ASSET || "USDT";

/** OpenAI vision model used for screenshot analysis. */
export const OPENAI_VISION_MODEL =
  process.env.OPENAI_VISION_MODEL || "gpt-4o-mini";

/** Supabase storage bucket that holds match screenshots. */
export const SCREENSHOT_BUCKET = "screenshots";

export const MAX_SCREENSHOT_BYTES = 8 * 1024 * 1024; // 8MB
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
