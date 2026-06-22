import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  completeContract,
  deleteContract,
  updateContractStatus,
} from "@/lib/contracts-db";
import type { ContractStatus } from "@/lib/types";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const body = await request.json();
    const status = body.status as ContractStatus;
    if (!["active", "completed", "cancelled"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    if (status === "completed") {
      const kmAtReturn = Number(body.kmAtReturn);
      if (!Number.isFinite(kmAtReturn) || kmAtReturn < 0) {
        return NextResponse.json(
          { error: "Enter the current odometer reading before completing the contract" },
          { status: 400 }
        );
      }

      try {
        const contract = await completeContract(id, kmAtReturn);
        return NextResponse.json(contract);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not complete contract";
        return NextResponse.json({ error: message }, { status: 400 });
      }
    }

    const contract = await updateContractStatus(id, status);
    if (!contract) return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    return NextResponse.json(contract);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await deleteContract(id);
  if (!deleted) return NextResponse.json({ error: "Contract not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
