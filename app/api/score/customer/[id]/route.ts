import { NextResponse } from "next/server";
import { computeAllScores } from "@/lib/scoring/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const computations = await computeAllScores();
    const found = computations.find((c) => c.customer.id === id);
    if (!found)
      return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json({ score: found.deal, matches: found.matches });
  } catch (e) {
    const message = e instanceof Error ? e.message : "error";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
