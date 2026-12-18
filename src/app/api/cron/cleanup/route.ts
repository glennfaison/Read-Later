import { and, eq, lt, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api";
import { getEnvironment } from "@/lib/env";
import { getDatabase } from "@/lib/db";
import { timedMessages } from "@/lib/schema";
import { deleteStoredObjects } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { CRON_SECRET } = getEnvironment();
    if (!CRON_SECRET) {
      return NextResponse.json({ error: "Cleanup is not configured." }, { status: 503 });
    }
    if (request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const now = new Date();
    const pendingCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const expiredMessages = await getDatabase()
      .select()
      .from(timedMessages)
      .where(
        or(
          lt(timedMessages.expiresAt, now),
          and(eq(timedMessages.ready, false), lt(timedMessages.createdAt, pendingCutoff)),
        ),
      )
      .limit(100);

    for (const message of expiredMessages) {
      await deleteStoredObjects(message.attachments.map((attachment) => attachment.objectKey));
      await getDatabase()
        .delete(timedMessages)
        .where(eq(timedMessages.id, message.id));
    }

    return NextResponse.json({ deleted: expiredMessages.length });
  } catch (error) {
    return errorResponse(error);
  }
}
