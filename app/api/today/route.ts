import { NextResponse } from "next/server";
import { computeAllScores } from "@/lib/scoring/service";
import { buildTodayFeed } from "@/lib/today/build-feed";

export async function GET() {
  try {
    const computations = await computeAllScores();
    const feed = buildTodayFeed(computations);
    return NextResponse.json({
      cards: feed,
      stats: {
        customers: computations.length,
        near_closing: feed.filter((c) => c.kind === "near_closing").length,
        burning: feed.filter((c) => c.kind === "burning").length,
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "error";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
