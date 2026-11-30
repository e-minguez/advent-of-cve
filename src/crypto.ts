import type { EncryptedBlob } from './types';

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
  return value.trim().toLowerCase();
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
