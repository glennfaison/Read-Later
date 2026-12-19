import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { ApiError, errorResponse, noStoreHeaders, validateMessageId } from "@/lib/api";
import { getDatabase } from "@/lib/db";
import { isExpired } from "@/lib/message-rules";
import { timedMessages } from "@/lib/schema";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    validateMessageId(id);
    const [message] = await getDatabase()
      .select({
        unlockAt: timedMessages.unlockAt,
        expiresAt: timedMessages.expiresAt,
        ready: timedMessages.ready,
      })
      .from(timedMessages)
      .where(eq(timedMessages.id, id))
      .limit(1);

    if (!message || !message.ready || isExpired(message.expiresAt)) {
      throw new ApiError("This message is unavailable.", 404);
    }
    return NextResponse.json(
      { unlockAt: message.unlockAt.toISOString() },
      { headers: noStoreHeaders() },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
