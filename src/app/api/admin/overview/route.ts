import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getOverviewData } from "@/lib/overview";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(await getOverviewData());
}
