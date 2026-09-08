import type { AiSignals } from "@/types";

export interface LlmProvider {
  extractSignals(notes: string, context: string): Promise<AiSignals>;
}

const DEFAULT_SIGNALS: AiSignals = {
  sentiment: "neutral",
  objection: "none",
  buying_signal: 0,
  next_action: "",
  confidence: 0,
};

export function isAiEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

function coerceSignals(raw: unknown): AiSignals {
  if (!raw || typeof raw !== "object") return DEFAULT_SIGNALS;
  const r = raw as Record<string, unknown>;
  const sentiment = ["positive", "neutral", "negative"].includes(String(r.sentiment))
    ? (r.sentiment as AiSignals["sentiment"])
    : "neutral";
  const objection = ["price", "location", "condition", "legal", "other", "none"].includes(
    String(r.objection)
  )
    ? (r.objection as AiSignals["objection"])
    : "none";
  return {
    sentiment,
    objection,
    buying_signal: clamp01(Number(r.buying_signal)),
    next_action: String(r.next_action ?? "").slice(0, 200),
    confidence: clamp01(Number(r.confidence)),
  };
}

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function buildPrompt(notes: string, context: string): string {
  return `تو دستیار یک مشاور املاک ایرانی هستی. یادداشت زیر نتیجه یک تماس/بازدید است.
${context ? `زمینه: ${context}` : ""}

یادداشت:
"""${notes}"""

فقط و فقط JSON معتبر با این ساختار برگردان، بدون هیچ متن اضافه:
{"sentiment":"positive|neutral|negative","objection":"price|location|condition|legal|other|none","buying_signal":0.0,"next_action":"...","confidence":0.0}

buying_signal عدد بین 0 تا 1 است که نشان می‌دهد مشتری چقدر به خرید نزدیک است.
next_action یک اقدام بعدی کوتاه به فارسی است.`;
}

export function createGeminiProvider(): LlmProvider {
  return {
    async extractSignals(notes: string, context: string): Promise<AiSignals> {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) return { ...DEFAULT_SIGNALS };
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12_000);
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: buildPrompt(notes, context) }] }],
              generationConfig: { temperature: 0.2, maxOutputTokens: 256 },
            }),
            signal: controller.signal,
          }
        );
        if (!res.ok) return { ...DEFAULT_SIGNALS };
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        const cleaned = text
          .replace(/^```(?:json)?\s*/m, "")
          .replace(/```\s*$/m, "")
          .trim();
        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");
        if (start === -1 || end === -1) return { ...DEFAULT_SIGNALS };
        return coerceSignals(JSON.parse(cleaned.slice(start, end + 1)));
      } catch {
        return { ...DEFAULT_SIGNALS };
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}
