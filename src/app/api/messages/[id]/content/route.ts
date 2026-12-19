import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { ApiError, errorResponse, noStoreHeaders, validateMessageId } from "@/lib/api";
import { getDatabase } from "@/lib/db";
import { isExpired, isUnlocked } from "@/lib/message-rules";
import { timedMessages } from "@/lib/schema";
import { createDownloadUrl } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    validateMessageId(id);
    const [message] = await getDatabase()
      .select()
      .from(timedMessages)
      .where(eq(timedMessages.id, id))
      .limit(1);

    if (!message || !message.ready || isExpired(message.expiresAt)) {
      throw new ApiError("This message is unavailable.", 404);
    }
    if (!isUnlocked(message.unlockAt)) {
      throw new ApiError("This message is not unlocked yet.", 403);
    }

    const attachments = await Promise.all(
      message.attachments.map(async (attachment) => ({
        id: attachment.id,
        downloadUrl: await createDownloadUrl(attachment.objectKey),
      })),
    );
    return NextResponse.json(
      { ciphertext: message.ciphertext, iv: message.iv, attachments },
      { headers: noStoreHeaders() },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
