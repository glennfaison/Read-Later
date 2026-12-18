import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status, headers: { "Cache-Control": "no-store, private" } },
    );
  }

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400, headers: { "Cache-Control": "no-store, private" } },
    );
  }

  console.error(
    "Timed message API request failed.",
    error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error",
  );
  return NextResponse.json(
    { error: "The request could not be completed. Please try again." },
    { status: 500, headers: { "Cache-Control": "no-store, private" } },
  );
}

export async function readJson(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 512 * 1024) {
    throw new ApiError("Request body is too large.", 413);
  }
  try {
    return await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) throw error;
    throw new ApiError("Request body could not be read.", 400);
  }
}

export function readBearerToken(request: Request): string {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    throw new ApiError("This management link is invalid or unavailable.", 404);
  }
  return authorization.slice("Bearer ".length);
}

export function validateMessageId(value: string): void {
  if (!/^[A-Za-z0-9_-]{24}$/.test(value)) {
    throw new ApiError("This message is unavailable.", 404);
  }
}

export function validateCiphertext(value: unknown): asserts value is string {
  if (
    typeof value !== "string" ||
    value.length < 1 ||
    value.length > 300_000 ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  ) {
    throw new ApiError("Encrypted message content is invalid.", 400);
  }
}

export function validateIv(value: unknown): asserts value is string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{16}$/.test(value)) {
    throw new ApiError("Encrypted message content is invalid.", 400);
  }
}

export function noStoreHeaders(): HeadersInit {
  return { "Cache-Control": "no-store, private" };
}
