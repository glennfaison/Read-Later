import { BlobNotFoundError } from "@vercel/blob";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_ENCRYPTED_ATTACHMENT_BYTES } from "./message-rules";

const blob = vi.hoisted(() => ({
  deleteBlobs: vi.fn(),
  headBlob: vi.fn(),
  issueSignedToken: vi.fn(),
  presignUrl: vi.fn(),
}));

vi.mock("@vercel/blob", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@vercel/blob")>();
  return {
    ...actual,
    del: blob.deleteBlobs,
    head: blob.headBlob,
    issueSignedToken: blob.issueSignedToken,
    presignUrl: blob.presignUrl,
  };
});

describe("Vercel Blob storage", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("STORAGE_PROVIDER", "vercel-blob");
    vi.stubEnv("BLOB_STORE_ID", "store_test");
    vi.stubEnv("VERCEL_OIDC_TOKEN", "test-token");
    blob.deleteBlobs.mockReset();
    blob.headBlob.mockReset();
    blob.issueSignedToken.mockReset().mockResolvedValue({
      delegationToken: "public-delegation",
      clientSigningToken: "server-only-signing-key",
      validUntil: Date.now() + 5 * 60 * 1000,
    });
    blob.presignUrl.mockReset().mockResolvedValue({
      presignedUrl: "https://private.blob.vercel-storage.com/signed",
    });
  });

  it("issues private, path-scoped upload URLs with the encrypted size cap", async () => {
    const { createUploadUrl } = await import("./storage");
    const objectKey = "timed-messages/message/attachments/object";

    await expect(createUploadUrl(objectKey)).resolves.toBe(
      "https://private.blob.vercel-storage.com/signed",
    );
    expect(blob.issueSignedToken).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: objectKey,
        operations: ["put"],
        allowedContentTypes: ["application/octet-stream"],
        maximumSizeInBytes: MAX_ENCRYPTED_ATTACHMENT_BYTES,
      }),
    );
    expect(blob.presignUrl).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        operation: "put",
        pathname: objectKey,
        access: "private",
        allowedContentTypes: ["application/octet-stream"],
        maximumSizeInBytes: MAX_ENCRYPTED_ATTACHMENT_BYTES,
        allowOverwrite: false,
      }),
    );
  });

  it("issues private, path-scoped download URLs", async () => {
    const { createDownloadUrl } = await import("./storage");
    const objectKey = "timed-messages/message/attachments/object";

    await createDownloadUrl(objectKey);

    expect(blob.issueSignedToken).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: objectKey,
        operations: ["get"],
      }),
    );
    expect(blob.presignUrl).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        operation: "get",
        pathname: objectKey,
        access: "private",
        useCache: false,
      }),
    );
  });

  it("returns null for a missing object but propagates other metadata errors", async () => {
    const { getStoredObjectSize } = await import("./storage");
    blob.headBlob.mockRejectedValueOnce(new BlobNotFoundError());

    await expect(getStoredObjectSize("missing")).resolves.toBeNull();

    const failure = new Error("Blob service unavailable");
    blob.headBlob.mockRejectedValueOnce(failure);
    await expect(getStoredObjectSize("object")).rejects.toBe(failure);
  });

  it("deletes all provided object keys and skips empty batches", async () => {
    const { deleteStoredObjects } = await import("./storage");
    const objectKeys = ["first", "second"];

    await deleteStoredObjects([]);
    expect(blob.deleteBlobs).not.toHaveBeenCalled();

    await deleteStoredObjects(objectKeys);
    expect(blob.deleteBlobs).toHaveBeenCalledWith(objectKeys);
  });

  it("lets the Blob SDK resolve the OIDC token when the store is connected", async () => {
    vi.stubEnv("VERCEL_OIDC_TOKEN", "");
    const { createDownloadUrl } = await import("./storage");

    await expect(createDownloadUrl("object")).resolves.toBe(
      "https://private.blob.vercel-storage.com/signed",
    );
    expect(blob.issueSignedToken).toHaveBeenCalled();
  });

  it("fails explicitly when the connected store ID is missing", async () => {
    vi.stubEnv("BLOB_STORE_ID", "");
    const { createDownloadUrl } = await import("./storage");

    await expect(createDownloadUrl("object")).rejects.toThrow(
      "Vercel Blob storage is not fully configured.",
    );
  });
});
