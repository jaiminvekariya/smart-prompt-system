import { NextResponse } from "next/server";
import { getServerProviderStatus } from "@/lib/llm";

export async function GET() {
  return NextResponse.json({
    providers: getServerProviderStatus(),
  });
}
