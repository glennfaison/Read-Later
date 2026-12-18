import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnvironment } from "./env";

type StorageConfiguration = {
  client: S3Client;
  bucket: string;
};

let storageConfiguration: StorageConfiguration | undefined;

function getStorage(): StorageConfiguration {
  if (storageConfiguration) return storageConfiguration;

  const environment = getEnvironment();
  if (
    !environment.S3_BUCKET ||
    !environment.S3_ACCESS_KEY_ID ||
    !environment.S3_SECRET_ACCESS_KEY
  ) {
    throw new Error("S3-compatible storage is not fully configured.");
  }

  storageConfiguration = {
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
  const { client, bucket } = getStorage();
  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: "application/octet-stream",
    }),
    { expiresIn: 300 },
  );
}

export async function createDownloadUrl(objectKey: string): Promise<string> {
  const { client, bucket } = getStorage();
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
    }),
    { expiresIn: 120 },
  );
}

export async function getStoredObjectSize(objectKey: string): Promise<number | null> {
  const { client, bucket } = getStorage();
  try {
    const result = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: objectKey }),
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

  const { client, bucket } = getStorage();
  const result = await client.send(
    new DeleteObjectsCommand({
      Bucket: bucket,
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
