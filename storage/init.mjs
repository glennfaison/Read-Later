import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import "dotenv/config";

const { S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } =
  process.env;

if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
  throw new Error("S3_ENDPOINT, S3_BUCKET, and local S3 credentials are required.");
}

const endpoint = new URL(S3_ENDPOINT);
if (
  endpoint.protocol !== "http:" ||
  !["localhost", "127.0.0.1", "::1"].includes(endpoint.hostname)
) {
  throw new Error("Local bucket initialization only supports a localhost HTTP endpoint.");
}

const client = new S3Client({
  endpoint: endpoint.toString(),
  region: S3_REGION ?? "us-east-1",
  forcePathStyle: true,
  credentials: {
    accessKeyId: S3_ACCESS_KEY_ID,
    secretAccessKey: S3_SECRET_ACCESS_KEY,
  },
});

try {
  await client.send(new HeadBucketCommand({ Bucket: S3_BUCKET }));
  console.log(`Local bucket "${S3_BUCKET}" is ready.`);
} catch (error) {
  const status =
    typeof error === "object" &&
    error !== null &&
    "$metadata" in error &&
    typeof error.$metadata === "object" &&
    error.$metadata !== null &&
    "httpStatusCode" in error.$metadata &&
    typeof error.$metadata.httpStatusCode === "number"
      ? error.$metadata.httpStatusCode
      : undefined;
  const name =
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    typeof error.name === "string"
      ? error.name
      : undefined;

  if (status !== 404 && name !== "NotFound" && name !== "NoSuchBucket") {
    throw error;
  }

  await client.send(new CreateBucketCommand({ Bucket: S3_BUCKET }));
  console.log(`Created local bucket "${S3_BUCKET}".`);
}
