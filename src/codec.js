/**
 * URL-safe base64 JSON codec for serverless card sharing (#/card/<payload>).
 */

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function'
    ? btoa(binary)
    : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/')
    + '==='.slice((str.length + 3) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function encodeCardPayload(cardObj) {
  const json = JSON.stringify(cardObj);
  const bytes = new TextEncoder().encode(json);
  return toBase64Url(bytes);
}

export function decodeCardPayload(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Empty card payload');
  }
  const bytes = fromBase64Url(token);
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== 'object' || !parsed.name) {
    throw new Error('Malformed card payload');
  }
  return parsed;
}
