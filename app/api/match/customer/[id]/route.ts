import { NextResponse } from "next/server";
import { loadUserData, activeCustomers, availableProperties } from "@/lib/scoring/service";
import { rankProperties } from "@/lib/scoring/match-score";
import type { Customer } from "@/types";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { customers, properties } = await loadUserData();
    const customer = customers.find((c) => c.id === id);
    if (!customer)
      return NextResponse.json({ error: "not found" }, { status: 404 });
    void activeCustomers;
    void availableProperties;
    const matches = rankProperties(customer as Customer, availableProperties(properties));
    return NextResponse.json({ matches });
  } catch (e) {
    const message = e instanceof Error ? e.message : "error";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
