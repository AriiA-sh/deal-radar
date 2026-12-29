import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { seedSampleData } from "@/lib/sample-data";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const [customersCount, propertiesCount] = await Promise.all([
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("owner_user_id", user.id),
    supabase
      .from("properties")
      .select("id", { count: "exact", head: true })
      .eq("owner_user_id", user.id),
  ]);

  if ((customersCount.count ?? 0) > 0 || (propertiesCount.count ?? 0) > 0) {
    return NextResponse.json(
      { error: "Sample data can only be loaded into an empty workspace." },
      { status: 409 }
    );
  }

  try {
    const created = await seedSampleData(supabase, user.id);
    return NextResponse.json({ ok: true, created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load sample data." },
      { status: 500 }
    );
  }
}
