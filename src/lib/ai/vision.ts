/**
 * AI screenshot analysis using OpenAI Vision (OCR + image understanding).
 * Reads eFootball result + statistics screenshots and returns a structured verdict.
 */
import "server-only";
import OpenAI from "openai";
import { OPENAI_VISION_MODEL } from "@/lib/config";
import type { AIAnalysis } from "@/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are an expert analyzer of "eFootball" mobile game screenshots.
You will be given match result and statistics screenshots.
Extract the following from the images and ALWAYS respond with a single JSON object (no markdown):

{
  "playerA": "<display name of player A as shown>",
  "playerB": "<display name of player B as shown>",
  "scoreA": <integer goals for player A>,
  "scoreB": <integer goals for player B>,
  "winner": "player_a" | "player_b" | "draw" | "unknown",
  "matchFinished": <true if the match is clearly finished (final whistle / final score screen)>,
  "confidence": <0-100 how confident you are in the score>,
  "notes": "<short note about what you saw, or empty string>"
}

Rules:
- If a final score screen shows a score like "2 - 1", scoreA is the HOME/LEFT side and scoreB is the AWAY/RIGHT side.
- Never guess player names; use "" if not readable.
- If the match is not finished, set matchFinished=false.
- Respond with valid JSON only.`;

function normalize(raw: Record<string, unknown>): AIAnalysis {
  return {
    playerA: String(raw.playerA ?? "").trim(),
    playerB: String(raw.playerB ?? "").trim(),
    scoreA: Math.max(0, Math.round(Number(raw.scoreA) || 0)),
    scoreB: Math.max(0, Math.round(Number(raw.scoreB) || 0)),
    winner: ["player_a", "player_b", "draw", "unknown"].includes(
      String(raw.winner)
    )
      ? (raw.winner as AIAnalysis["winner"])
      : "unknown",
    matchFinished: Boolean(raw.matchFinished),
    confidence: Math.min(100, Math.max(0, Number(raw.confidence) || 0)),
    notes: String(raw.notes ?? "").trim(),
  };
}

/**
 * Analyze a set of screenshots belonging to one player.
 * Returns a normalized AIAnalysis.
 */
export async function analyzeScreenshots(imageUrls: string[]): Promise<AIAnalysis> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  if (imageUrls.length === 0) {
    throw new Error("No screenshots to analyze");
  }

  const response = await openai.chat.completions.create({
    model: OPENAI_VISION_MODEL,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Analyze these eFootball screenshots.",
          },
          ...imageUrls.map((url) => ({
            type: "image_url" as const,
            image_url: { url },
          })),
        ],
      },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("AI returned an empty response");
  }

  try {
    return normalize(JSON.parse(content));
  } catch {
    throw new Error("AI returned invalid JSON");
  }
}
