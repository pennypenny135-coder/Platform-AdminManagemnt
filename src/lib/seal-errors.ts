import { NextResponse } from "next/server";
import type { Department, SealType } from "@/types/seal";

export interface NewApplicationInput {
  applicantName: string;
  department: Department;
  sealType: SealType;
  reason: string;
}

export class SealError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function sealErrorResponse(error: unknown) {
  if (error instanceof SealError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "伺服器發生錯誤，請稍後再試" }, { status: 500 });
}
