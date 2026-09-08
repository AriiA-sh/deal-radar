import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createGeminiProvider,
  isAiEnabled,
  type DealInsightContext,
} from "@/lib/ai/gemini";

type FetchMock = typeof fetch;

function mockGemini(text: string, ok = true, status = 200) {
  globalThis.fetch = vi.fn(async () => {
    const body = ok
      ? JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })
      : JSON.stringify({ error: { message: "boom" } });
    return new Response(body, { status });
  }) as unknown as FetchMock;
}

function sampleContext(): DealInsightContext {
  return {
    customerName: "آقای محمدی",
    stage: "visited",
    stageLabel: "بازدید",
    score: 70,
    nextAction: "پیگیری و دعوت به مذاکره",
    strongestFactor: "بازدید انجام‌شده — ۱ بازدید انجام شده",
    weakestFactor: "سلامت پیگیری — ۱۵ روز بدون پیگیری",
    bestMatch: "تطابق ۹۰٪ — سعادت‌آباد ۸۵ متری",
    lastInteractionLabel: "۲ روز پیش",
    interactions: [
      { typeLabel: "بازدید", outcomeLabel: "مثبت", objectionLabel: "قیمت", notes: "از فایل راضی بود ولی روی قیمت چانه می‌زند", buyingSignal: 0.8 },
      { typeLabel: "تماس", outcomeLabel: "بی‌طرف", objectionLabel: "ندارد", notes: "نیازسنجی اولیه" },
    ],
  };
}

afterEach(() => {
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;
  vi.restoreAllMocks();
});

describe("isAiEnabled", () => {
  it("respects GEMINI_API_KEY env", () => {
    expect(isAiEnabled()).toBe(false);
    process.env.GEMINI_API_KEY = "AIza-test";
    expect(isAiEnabled()).toBe(true);
  });
});

describe("extractSignals", () => {
  it("parses JSON wrapped in code fences", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini(
      '```json\n{"sentiment":"positive","objection":"price","buying_signal":0.85,"next_action":"پیشنهاد تخفیف","confidence":0.9}\n```'
    );
    const signals = await createGeminiProvider().extractSignals("یادداشت", "زمینه");
    expect(signals.sentiment).toBe("positive");
    expect(signals.objection).toBe("price");
    expect(signals.buying_signal).toBe(0.85);
    expect(signals.next_action).toContain("تخفیف");
    expect(signals.confidence).toBe(0.9);
  });

  it("falls back to defaults on invalid JSON", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini("نه، JSON نبود");
    const signals = await createGeminiProvider().extractSignals("x", "y");
    expect(signals.buying_signal).toBe(0);
    expect(signals.objection).toBe("none");
  });

  it("returns defaults silently when API errors", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini("", false, 429);
    const signals = await createGeminiProvider().extractSignals("x", "y");
    expect(signals).toEqual({
      sentiment: "neutral",
      objection: "none",
      buying_signal: 0,
      next_action: "",
      confidence: 0,
    });
  });

  it("returns defaults when no key configured", async () => {
    const signals = await createGeminiProvider().extractSignals("x", "y");
    expect(signals.buying_signal).toBe(0);
  });
});

describe("explainDeal", () => {
  it("returns the Persian narrative trimmed", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    const text =
      "آقای محمدی بعد از بازدید از فایل سعادت‌آباد خیلی نزدیک به تصمیم است؛ تنها مانع قیمت است. با یک پیشنهاد مذاکره کوچک می‌توان همین هفته به مرحله رزرو رسید.";
    mockGemini(text);
    const result = await createGeminiProvider().explainDeal(sampleContext());
    expect(result).toBe(text);
  });

  it("strips surrounding code fences if present", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini("```text\nاین تحلیل نمونه است.\n```");
    const result = await createGeminiProvider().explainDeal(sampleContext());
    expect(result).toBe("این تحلیل نمونه است.");
  });

  it("returns empty string when the API is not reachable", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini("", false, 500);
    const result = await createGeminiProvider().explainDeal(sampleContext());
    expect(result).toBe("");
  });
});