import {
  BlobNotFoundError,
  del as deleteBlobs,
  head as headBlob,
  issueSignedToken,
  presignUrl,
} from "@vercel/blob";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnvironment } from "./env";
import { MAX_ENCRYPTED_ATTACHMENT_BYTES } from "./message-rules";

type StorageConfiguration =
  | { provider: "vercel-blob" }
  | { provider: "s3"; client: S3Client; bucket: string };

let storageConfiguration: StorageConfiguration | undefined;

function getStorage(): StorageConfiguration {
  if (storageConfiguration) return storageConfiguration;

  const environment = getEnvironment();
  if (environment.STORAGE_PROVIDER === "vercel-blob") {
    if (!environment.BLOB_STORE_ID || !environment.VERCEL_OIDC_TOKEN) {
      throw new Error("Vercel Blob storage is not fully configured.");
    }

    storageConfiguration = { provider: "vercel-blob" };
    return storageConfiguration;
  }

  if (
    !environment.S3_BUCKET ||
    !environment.S3_ACCESS_KEY_ID ||
    !environment.S3_SECRET_ACCESS_KEY
  ) {
    throw new Error("S3-compatible storage is not fully configured.");
  }

  storageConfiguration = {
    provider: "s3",
    client: new S3Client({
      region: environment.S3_REGION,
      endpoint: environment.S3_ENDPOINT,
      forcePathStyle: environment.S3_FORCE_PATH_STYLE === "true",
      credentials: {
        accessKeyId: environment.S3_ACCESS_KEY_ID,
        secretAccessKey: environment.S3_SECRET_ACCESS_KEY,
      },
    }),
    bucket: environment.S3_BUCKET,
  };
  return storageConfiguration;
}

export async function createUploadUrl(objectKey: string): Promise<string> {
  const storage = getStorage();
  if (storage.provider === "vercel-blob") {
    const validUntil = Date.now() + 5 * 60 * 1000;
    const allowedContentTypes = ["application/octet-stream"];
    const signedToken = await issueSignedToken({
      pathname: objectKey,
      operations: ["put"],
      validUntil,
      allowedContentTypes,
      maximumSizeInBytes: MAX_ENCRYPTED_ATTACHMENT_BYTES,
    });
    const { presignedUrl } = await presignUrl(signedToken, {
      operation: "put",
      pathname: objectKey,
      access: "private",
      validUntil,
      allowedContentTypes,
      maximumSizeInBytes: MAX_ENCRYPTED_ATTACHMENT_BYTES,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return presignedUrl;
  }

  return getSignedUrl(
    storage.client,
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: objectKey,
      ContentType: "application/octet-stream",
    }),
    { expiresIn: 300 },
  );
}

export async function createDownloadUrl(objectKey: string): Promise<string> {
  const storage = getStorage();
  if (storage.provider === "vercel-blob") {
    const validUntil = Date.now() + 2 * 60 * 1000;
    const signedToken = await issueSignedToken({
      pathname: objectKey,
      operations: ["get"],
      validUntil,
    });
    const { presignedUrl } = await presignUrl(signedToken, {
      operation: "get",
      pathname: objectKey,
      access: "private",
      validUntil,
      useCache: false,
    });
    return presignedUrl;
  }

  return getSignedUrl(
    storage.client,
    new GetObjectCommand({
      Bucket: storage.bucket,
      Key: objectKey,
    }),
    { expiresIn: 120 },
  );
}

export async function getStoredObjectSize(objectKey: string): Promise<number | null> {
  const storage = getStorage();
  if (storage.provider === "vercel-blob") {
    try {
      return (await headBlob(objectKey)).size;
    } catch (error) {
      if (error instanceof BlobNotFoundError) return null;
      throw error;
    }
  }

  try {
    const result = await storage.client.send(
      new HeadObjectCommand({ Bucket: storage.bucket, Key: objectKey }),
    );
    return result.ContentLength ?? null;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "$metadata" in error &&
      typeof error.$metadata === "object" &&
      error.$metadata !== null &&
      "httpStatusCode" in error.$metadata &&
      error.$metadata.httpStatusCode === 404
    ) {
      return null;
    }
    throw error;
  }
}

export async function deleteStoredObjects(objectKeys: string[]): Promise<void> {
  if (objectKeys.length === 0) return;

  const storage = getStorage();
  if (storage.provider === "vercel-blob") {
    await deleteBlobs(objectKeys);
    return;
  }

  const result = await storage.client.send(
    new DeleteObjectsCommand({
      Bucket: storage.bucket,
      Delete: {
        Objects: objectKeys.map((Key) => ({ Key })),
        Quiet: false,
      },
    }),
  );
  if (result.Errors?.length) {
    throw new Error("One or more encrypted attachments could not be deleted.");
  }
}
