import type { AltAnswerKey, EncryptedBlob } from './types';

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function normalizeAnswer(value: string): string {
  // Keep in sync with scripts/prepare-content.mjs
  return value
    .replace(/^[\s"'`]+|[\s"'`]+$/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export async function deriveAnswerKey(salt: string, rawAnswer: string): Promise<{
  keyBytes: ArrayBuffer;
  verifyHash: string;
}> {
  const enc = new TextEncoder();
  const keyBytes = await crypto.subtle.digest(
    'SHA-256',
    enc.encode(`${salt}:${normalizeAnswer(rawAnswer)}`),
  );
  const verifyDigest = await crypto.subtle.digest(
    'SHA-256',
    enc.encode(`verify:${toHex(keyBytes)}`),
  );
  return {
    keyBytes,
    verifyHash: toHex(verifyDigest),
  };
}

export async function decryptPayload<T>(blob: EncryptedBlob, keyBytes: ArrayBuffer): Promise<T> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'AES-GCM' },
    false,
    ['decrypt'],
  );
  const iv = fromBase64(blob.iv);
  const ct = fromBase64(blob.ct);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cryptoKey, ct);
  const text = new TextDecoder().decode(plainBuf);
  return JSON.parse(text) as T;
}

/** Combine the Part 2 keys of all doors, in day order, into the bonus page key. */
export async function deriveLearnedKey(part2Keys: ArrayBuffer[]): Promise<ArrayBuffer> {
  // Keep in sync with sealLearnedPage() in scripts/prepare-content.mjs
  return crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`learned:${part2Keys.map(toHex).join(':')}`),
  );
}

function fromHex(hex: string): ArrayBuffer {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out.buffer;
}

/**
 * Resolve the decryption key for an attempted answer. The primary answer derives the key
 * directly; accepted alternate answers unwrap the primary key from their own slot.
 * Returns null when the attempt matches nothing.
 */
export async function resolveAnswerKey(
  part: { salt: string; verifyHash: string; altKeys?: AltAnswerKey[] },
  rawAnswer: string,
): Promise<ArrayBuffer | null> {
  const { keyBytes, verifyHash } = await deriveAnswerKey(part.salt, rawAnswer);
  if (verifyHash === part.verifyHash) return keyBytes;
  const slot = part.altKeys?.find((k) => k.verifyHash === verifyHash);
  if (!slot) return null;
  const { k } = await decryptPayload<{ k: string }>(slot.wrapped, keyBytes);
  return fromHex(k);
}
