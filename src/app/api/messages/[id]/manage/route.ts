import { and, eq, gt } from "drizzle-orm";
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
import { matchesCapabilityToken } from "@/lib/capability";
import { getDatabase } from "@/lib/db";
import {
  isExpired,
  isUnlocked,
  validateStoredAttachments,
} from "@/lib/message-rules";
import { timedMessages, type StoredAttachment } from "@/lib/schema";
import {
  createDownloadUrl,
  deleteStoredObjects,
  getStoredObjectSize,
} from "@/lib/storage";

export const runtime = "nodejs";

async function findAuthorizedMessage(id: string, token: string) {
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
  return message;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    validateMessageId(id);
    const message = await findAuthorizedMessage(id, readBearerToken(request));
    const attachments = await Promise.all(
      message.attachments.map(async (attachment) => ({
        ...attachment,
        downloadUrl: await createDownloadUrl(attachment.objectKey),
      })),
    );
    return NextResponse.json(
      {
        unlockAt: message.unlockAt.toISOString(),
        ciphertext: message.ciphertext,
        iv: message.iv,
        attachments,
      },
      { headers: noStoreHeaders() },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    validateMessageId(id);
    const message = await findAuthorizedMessage(id, readBearerToken(request));
    if (isUnlocked(message.unlockAt)) {
      throw new ApiError("Messages cannot be edited after they unlock.", 409);
    }

    const body = await readJson(request);
    if (typeof body !== "object" || body === null) {
      throw new ApiError("Request body is invalid.", 400);
    }
    const input = body as Record<string, unknown>;
    validateCiphertext(input.ciphertext);
    validateIv(input.iv);

    let attachments: StoredAttachment[];
    try {
      attachments = validateStoredAttachments(input.attachments, id);
    } catch (error) {
      if (error instanceof Error) throw new ApiError(error.message, 400);
      throw error;
    }
    const sizes = await Promise.all(
      attachments.map((attachment) => getStoredObjectSize(attachment.objectKey)),
    );
    if (sizes.some((size, index) => size !== attachments[index].encryptedSize)) {
      throw new ApiError("An attachment upload is incomplete. Please retry.", 400);
    }

    const updated = await getDatabase()
      .update(timedMessages)
      .set({
        ciphertext: input.ciphertext,
        iv: input.iv,
        attachments,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(timedMessages.id, id),
          eq(timedMessages.ready, true),
          gt(timedMessages.unlockAt, new Date()),
          gt(timedMessages.expiresAt, new Date()),
        ),
      )
      .returning({ id: timedMessages.id });
    if (updated.length === 0) {
      throw new ApiError("Messages cannot be edited after they unlock.", 409);
    }

    const retainedKeys = new Set(attachments.map((attachment) => attachment.objectKey));
    const removedKeys = message.attachments
      .map((attachment) => attachment.objectKey)
      .filter((key) => !retainedKeys.has(key));
    await deleteStoredObjects(removedKeys);

    return NextResponse.json({ saved: true }, { headers: noStoreHeaders() });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    validateMessageId(id);
    const message = await findAuthorizedMessage(id, readBearerToken(request));
    await deleteStoredObjects(message.attachments.map((attachment) => attachment.objectKey));
    await getDatabase()
      .delete(timedMessages)
      .where(and(eq(timedMessages.id, id), gt(timedMessages.expiresAt, new Date())));
    return NextResponse.json({ deleted: true }, { headers: noStoreHeaders() });
  } catch (error) {
    return errorResponse(error);
  }
}
