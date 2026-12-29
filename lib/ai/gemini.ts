import type { AiSignals } from "@/types";

export interface DealInsightContext {
  customerName: string;
  stage: string;
  stageLabel: string;
  score: number;
  nextAction: string;
  strongestFactor: string;
  weakestFactor: string;
  bestMatch: string;
  lastInteractionLabel: string;
  interactions: {
    typeLabel: string;
    outcomeLabel: string;
    objectionLabel: string;
    notes?: string;
    buyingSignal?: number;
  }[];
}

export interface LlmProvider {
  readonly name: string;
  readonly model: string;
  readonly lastError: string;
  extractSignals(notes: string, context: string): Promise<AiSignals>;
  explainDeal(context: DealInsightContext): Promise<string>;
}

const DEFAULT_SIGNALS: AiSignals = {
  sentiment: "neutral",
  objection: "none",
  buying_signal: 0,
  next_action: "",
  confidence: 0,
};

const DEFAULT_MODEL = "gemini-3.6-flash";
const FALLBACK_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash-lite"];

export function isAiEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

function resolveModel(): string {
  const raw = process.env.GEMINI_MODEL?.trim();
  return raw ? raw.toLowerCase().replace(/\s+/g, "-") : DEFAULT_MODEL;
}

export function aiProviderLabel(): string {
  return isAiEnabled() ? `Gemini (free) — ${resolveModel()}` : "Disabled";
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
  return `You are a real estate deal assistant. The note below is the outcome of a recent call or visit.
${context ? `Context: ${context}` : ""}

Note:
"""${notes}"""

Reply with ONLY a valid JSON object in exactly this structure, with no extra text:
{"sentiment":"positive|neutral|negative","objection":"price|location|condition|legal|other|none","buying_signal":0.0,"next_action":"...","confidence":0.0}

buying_signal is a number between 0 and 1 indicating how close the customer is to buying.
next_action is a short next step written in English.`;
}

function buildInsightPrompt(ctx: DealInsightContext): string {
  const interactions = ctx.interactions
    .map((i) => {
      const base = `${i.typeLabel} (${i.outcomeLabel}) — Objection: ${i.objectionLabel}`;
      const note = i.notes ? ` Note: "${i.notes}"` : "";
      const bs = typeof i.buyingSignal === "number" ? ` Buying signal: ${(i.buyingSignal * 100).toFixed(0)}%` : "";
      return `- ${base}${note}${bs}`;
    })
    .join("\n");

  return `You are an experienced real estate sales coach helping a junior agent quickly grasp the story of a deal.

Customer file:
- Name: ${ctx.customerName}
- Stage: ${ctx.stageLabel}
- Deal score: ${ctx.score} out of 100
- Last activity: ${ctx.lastInteractionLabel}
- Strongest factor: ${ctx.strongestFactor}
- Weakest factor: ${ctx.weakestFactor}
- Best proposed listing: ${ctx.bestMatch}
- System next step: ${ctx.nextAction}

Interactions:
${interactions || "(No interactions logged yet)"}

In 3 to 6 short, precise English sentences, narrate the story of the deal: what the customer's situation is, why this score was given, where the main risk or opportunity lies, and what the single practical first step today should be. Use only the information in this file, quote the numbers exactly, and write a single fluent paragraph with no headings or extra text.

Important: respond entirely in English, with not a single word in any other language. Keep numbers in their current form. Do not include any structure, draft, heading, bullet list, or process notes, and do not mention how you are writing. Output only the final paragraph in one piece.`;
}

type GeminiResult = { ok: true; text: string } | { ok: false; reason: string; status?: number };

async function callGemini(apiKey: string, model: string, prompt: string, maxTokens: number): Promise<GeminiResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 75_000);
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
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens },
        }),
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      const body = await res.text();
      let reason = `HTTP ${res.status}: ${body.slice(0, 120)}`;
      try {
        const parsed = JSON.parse(body) as { error?: { message?: string } };
        if (parsed.error?.message) {
          reason = `HTTP ${res.status}: ${parsed.error.message.slice(0, 120)}`;
        }
      } catch {
        // keep the raw excerpt fallback
      }
      return { ok: false, status: res.status, reason };
    }
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) {
      const blocked = (data as { promptFeedback?: { blockReason?: string } }).promptFeedback?.blockReason;
      return { ok: false, reason: blocked ? `blocked: ${blocked}` : "empty response" };
    }
    return {
      ok: true,
      text: text
        .replace(/^\s*```[\w-]*\s*\n?/, "")
        .replace(/```\s*$/, "")
        .trim(),
    };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(timeout);
  }
}

export function shouldTryFallback(status?: number): boolean {
  return status === 404 || status === 429 || (typeof status === "number" && status >= 500);
}

export function createGeminiProvider(): LlmProvider {
  const apiKey = process.env.GEMINI_API_KEY ?? "";
  const model = resolveModel();
  let lastError = "";
  return {
    name: "Gemini (free)",
    model,
    get lastError() {
      return lastError;
    },
    async extractSignals(notes: string, context: string): Promise<AiSignals> {
      if (!apiKey) return { ...DEFAULT_SIGNALS };
      const chain = [model, ...FALLBACK_MODELS.filter((m) => m !== model)];
      let result: GeminiResult = { ok: false, reason: "not attempted" };
      for (const candidate of chain) {
        result = await callGemini(apiKey, candidate, buildPrompt(notes, context), 256);
        if (result.ok) break;
        lastError = result.reason;
        if (!shouldTryFallback(result.status)) break;
      }
      if (!result.ok) {
        lastError = result.reason;
        return { ...DEFAULT_SIGNALS };
      }
      const start = result.text.indexOf("{");
      const end = result.text.lastIndexOf("}");
      if (start === -1 || end === -1) {
        lastError = "no JSON in response";
        return { ...DEFAULT_SIGNALS };
      }
      try {
        return coerceSignals(JSON.parse(result.text.slice(start, end + 1)));
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
        return { ...DEFAULT_SIGNALS };
      }
    },
    async explainDeal(context: DealInsightContext): Promise<string> {
      if (!apiKey) return "";
      const chain = [model, ...FALLBACK_MODELS.filter((m) => m !== model)];
      for (const candidate of chain) {
        const result = await callGemini(apiKey, candidate, buildInsightPrompt(context), 640);
        if (result.ok) return result.text;
        lastError = result.reason;
        if (!shouldTryFallback(result.status)) break;
      }
      return "";
    },
  };
}