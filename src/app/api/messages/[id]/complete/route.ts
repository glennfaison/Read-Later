import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import {
  ApiError,
  errorResponse,
  noStoreHeaders,
  readBearerToken,
  readJson,
  validateCiphertext,
  validateIv,
  validateMessageId,
} from "@/lib/api";
import {
  matchesCapabilityToken,
} from "@/lib/capability";
import { getDatabase } from "@/lib/db";
import { isExpired } from "@/lib/message-rules";
import { timedMessages } from "@/lib/schema";
import { getStoredObjectSize } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    validateMessageId(id);
    const token = readBearerToken(request);
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) {
      throw new ApiError("Request body is invalid.", 400);
    }
    const input = body as Record<string, unknown>;
    validateCiphertext(input.ciphertext);
    validateIv(input.iv);

    const [message] = await getDatabase()
      .select()
      .from(timedMessages)
      .where(eq(timedMessages.id, id))
      .limit(1);
    if (
      !message ||
      message.ready ||
      isExpired(message.expiresAt) ||
      !matchesCapabilityToken(token, message.managementTokenHash)
    ) {
      throw new ApiError("This message is unavailable.", 404);
    }

    const objectSizes = await Promise.all(
      message.attachments.map((attachment) => getStoredObjectSize(attachment.objectKey)),
    );
    if (
      objectSizes.some(
        (size, index) => size === null || size !== message.attachments[index].encryptedSize,
      )
    ) {
      throw new ApiError("An attachment upload is incomplete. Please retry.", 400);
    }

    const updated = await getDatabase()
      .update(timedMessages)
      .set({
        ciphertext: input.ciphertext,
        iv: input.iv,
        ready: true,
        updatedAt: new Date(),
      })
      .where(and(eq(timedMessages.id, id), eq(timedMessages.ready, false)))
      .returning({ id: timedMessages.id });
    if (updated.length === 0) {
      throw new ApiError("This message is unavailable.", 404);
    }

    return NextResponse.json({ ready: true }, { headers: noStoreHeaders() });
  } catch (error) {
    return errorResponse(error);
  }
}
