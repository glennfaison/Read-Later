import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function createCapabilityToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashCapabilityToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isValidCapabilityToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function matchesCapabilityToken(token: string, storedHash: string): boolean {
  if (!isValidCapabilityToken(token) || !/^[a-f0-9]{64}$/.test(storedHash)) {
    return false;
  }

  const providedHash = Buffer.from(hashCapabilityToken(token), "hex");
  const expectedHash = Buffer.from(storedHash, "hex");
  return timingSafeEqual(providedHash, expectedHash);
}

export function createOpaqueId(): string {
  return randomBytes(18).toString("base64url");
}
