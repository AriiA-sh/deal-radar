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
  return isAiEnabled() ? `Gemini (رایگان) — ${resolveModel()}` : "غیرفعال";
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

function buildInsightPrompt(ctx: DealInsightContext): string {
  const interactions = ctx.interactions
    .map((i) => {
      const base = `${i.typeLabel} (${i.outcomeLabel}) — اعتراض: ${i.objectionLabel}`;
      const note = i.notes ? ` یادداشت: "${i.notes}"` : "";
      const bs = typeof i.buyingSignal === "number" ? ` سیگنال خرید: ${(i.buyingSignal * 100).toFixed(0)}٪` : "";
      return `- ${base}${note}${bs}`;
    })
    .join("\n");

  return `تو یک مربی باتجربهٔ فروش ملک در ایران هستی که به مشاور تازه‌کار کمک می‌کند «اصل داستان» یک معامله را سریع بفهمد.

پروندهٔ مشتری:
- نام: ${ctx.customerName}
- مرحله: ${ctx.stageLabel}
- امتیاز معامله: ${ctx.score} از ۱۰۰
- آخرین تعامل: ${ctx.lastInteractionLabel}
- قوی‌ترین جنبه: ${ctx.strongestFactor}
- ضعیف‌ترین جنبه: ${ctx.weakestFactor}
- بهترین فایل پیشنهادی: ${ctx.bestMatch}
- قدم بعدی سیستم: ${ctx.nextAction}

تعامل‌ها:
${interactions || "(هنوز تعاملی ثبت نشده)"}

در ۳ تا ۶ جملهٔ کوتاه و دقیق به فارسی «اصل داستان» را روایت کن: مشتری چه شرایطی دارد، چرا این امتیاز را گرفته، خطر یا فرصت اصلی کجاست، و اولین قدم عملی امروز چیست. فقط از اطلاعات همین پرونده استفاده کن، اعداد را عیناً ذکر کن، و بدون هیچ عنوان یا متن اضافه فقط یک پاراگراف روان بنویس.

مهم: کل پاسخ تو فقط و فقط به زبان فارسی باشد؛ حتی یک کلمه انگلیسی ننویس. اعداد را هم با همین شکل بنویس. هیچ ساختار، پیش‌نویس، عنوان، بولت، لیست یا توضیح فرایندی در پاسخ نده و هیچ‌چیز درباره چگونگی نوشتن نگو؛ فقط و فقط همان پاراگراف نهایی را یک‌جا بنویس.`;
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
      return { ok: false, status: res.status, reason: `HTTP ${res.status}: ${body.slice(0, 180)}` };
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

export function createGeminiProvider(): LlmProvider {
  const apiKey = process.env.GEMINI_API_KEY ?? "";
  const model = resolveModel();
  let lastError = "";
  return {
    name: "Gemini (رایگان)",
    model,
    get lastError() {
      return lastError;
    },
    async extractSignals(notes: string, context: string): Promise<AiSignals> {
      if (!apiKey) return { ...DEFAULT_SIGNALS };
      const result = await callGemini(apiKey, model, buildPrompt(notes, context), 256);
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
        if (result.status !== 429) break;
      }
      return "";
    },
  };
}