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
    customerName: "Mr. Mohammadi",
    stage: "visited",
    stageLabel: "Visited",
    score: 70,
    nextAction: "Follow up and move into negotiation",
    strongestFactor: "Visit completed — 1 visit completed",
    weakestFactor: "Follow-up health — 15 days without follow-up",
    bestMatch: "90% match — Saadat Abad 85 m2",
    lastInteractionLabel: "2 days ago",
    interactions: [
      { typeLabel: "Visit", outcomeLabel: "Positive", objectionLabel: "Price", notes: "They liked the listing but keep bargaining on price", buyingSignal: 0.8 },
      { typeLabel: "Call", outcomeLabel: "Neutral", objectionLabel: "None", notes: "Initial needs assessment" },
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
      '```json\n{"sentiment":"positive","objection":"price","buying_signal":0.85,"next_action":"Offer a discount","confidence":0.9}\n```'
    );
    const signals = await createGeminiProvider().extractSignals("Note", "Context");
    expect(signals.sentiment).toBe("positive");
    expect(signals.objection).toBe("price");
    expect(signals.buying_signal).toBe(0.85);
    expect(signals.next_action).toContain("discount");
    expect(signals.confidence).toBe(0.9);
  });

  it("falls back to defaults on invalid JSON", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini("That was not JSON");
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
  it("returns the English narrative trimmed", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    const text =
      "After visiting the Saadat Abad listing, Mr. Mohammadi is close to a decision; the only obstacle is price. A small negotiated concession could move this deal to the reserved stage as early as this week.";
    mockGemini(text);
    const result = await createGeminiProvider().explainDeal(sampleContext());
    expect(result).toBe(text);
  });

  it("strips surrounding code fences if present", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini("```text\nThis is a sample analysis.\n```");
    const result = await createGeminiProvider().explainDeal(sampleContext());
    expect(result).toBe("This is a sample analysis.");
  });

  it("returns empty string when the API is not reachable", async () => {
    process.env.GEMINI_API_KEY = "AIza-test";
    mockGemini("", false, 500);
    const result = await createGeminiProvider().explainDeal(sampleContext());
    expect(result).toBe("");
  });
});