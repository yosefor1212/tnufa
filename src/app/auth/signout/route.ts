import type { NextRequest } from "next/server";
import { handleSignOut } from "@/features/auth";

export async function POST(request: NextRequest) {
  return handleSignOut(request);
}
