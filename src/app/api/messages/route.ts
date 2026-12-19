import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db";
import { ApiError, errorResponse, readJson } from "@/lib/api";
import {
  createOpaqueId,
} from "@/lib/capability";
import {
  MESSAGE_RETENTION_MS,
  resolveUnlockTime,
  validateAttachmentDescriptors,
} from "@/lib/message-rules";
import { createUploadUrl } from "@/lib/storage";
import { timedMessages, type StoredAttachment } from "@/lib/schema";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    if (typeof body !== "object" || body === null) {
      throw new ApiError("Request body is invalid.", 400);
    }
    const input = body as Record<string, unknown>;
    if (
      typeof input.managementTokenHash !== "string" ||
      !/^[a-f0-9]{64}$/.test(input.managementTokenHash)
    ) {
      throw new ApiError("Management capability is invalid.", 400);
    }
    let unlockAt: Date;
    let descriptors: ReturnType<typeof validateAttachmentDescriptors>;
    try {
      unlockAt = resolveUnlockTime(input.unlockAt, input.sendNow);
      descriptors = validateAttachmentDescriptors(input.attachments);
    } catch (error) {
      if (error instanceof Error) throw new ApiError(error.message, 400);
      throw error;
    }
    const id = createOpaqueId();
    const attachments: StoredAttachment[] = descriptors.map((attachment) => ({
      id: attachment.id,
      objectKey: `timed-messages/${id}/attachments/${createOpaqueId()}`,
      encryptedSize: attachment.encryptedSize,
    }));

    const uploads = await Promise.all(
      attachments.map(async (attachment) => ({
        id: attachment.id,
        objectKey: attachment.objectKey,
        uploadUrl: await createUploadUrl(attachment.objectKey),
      })),
    );

    await getDatabase().insert(timedMessages).values({
      id,
      managementTokenHash: input.managementTokenHash,
      unlockAt,
      expiresAt: new Date(unlockAt.getTime() + MESSAGE_RETENTION_MS),
      attachments,
      ready: false,
    });

    return NextResponse.json(
      { id, unlockAt: unlockAt.toISOString(), uploads },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
