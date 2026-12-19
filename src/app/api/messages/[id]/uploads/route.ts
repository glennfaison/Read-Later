import { NextResponse } from "next/server";
import { ApiError, errorResponse, noStoreHeaders, readBearerToken, validateMessageId } from "@/lib/api";
import { createOpaqueId, matchesCapabilityToken } from "@/lib/capability";
import { getDatabase } from "@/lib/db";
import { isExpired, isUnlocked } from "@/lib/message-rules";
import { timedMessages } from "@/lib/schema";
import { createUploadUrl } from "@/lib/storage";
import { eq } from "drizzle-orm";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    validateMessageId(id);
    const token = readBearerToken(request);
    const [message] = await getDatabase()
      .select()
      .from(timedMessages)
      .where(eq(timedMessages.id, id))
      .limit(1);
    if (
      !message ||
      !message.ready ||
      isExpired(message.expiresAt) ||
      !matchesCapabilityToken(token, message.managementTokenHash)
    ) {
      throw new ApiError("This management link is invalid or unavailable.", 404);
    }
    if (isUnlocked(message.unlockAt)) {
      throw new ApiError("Messages cannot be edited after they unlock.", 409);
    }

    const attachmentId = createOpaqueId();
    const objectKey = `timed-messages/${id}/attachments/${createOpaqueId()}`;
    const uploadUrl = await createUploadUrl(objectKey);
    return NextResponse.json(
      { id: attachmentId, objectKey, uploadUrl },
      { headers: noStoreHeaders() },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
