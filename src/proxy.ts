import { NextResponse, type NextRequest } from "next/server";
import { createAgentMarkdownResponse } from "@/lib/agent-content";

export function proxy(request: NextRequest) {
  const markdownResponse = createAgentMarkdownResponse(request);
  if (markdownResponse) return markdownResponse;

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
