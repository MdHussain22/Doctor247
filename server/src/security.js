// Browser-origin validation for cookie-authenticated HTTP and Socket.IO traffic.
export function trustedOrigin(origin, host, { prod = false, origin: configured } = {}) {
  if (typeof origin !== 'string' || !origin || origin === 'null') return false;
  try {
    const u = new URL(origin);
    if (u.origin !== origin || !['http:', 'https:'].includes(u.protocol)) return false;
    if (prod && u.protocol !== 'https:') return false;
    if (configured && new URL(configured).origin === origin) return true;
    return typeof host === 'string' && u.host.toLowerCase() === host.toLowerCase();
  } catch { return false; }
}

export function browserRequestAllowed(headers, config) {
  if (headers.origin !== undefined) return trustedOrigin(headers.origin, headers.host, config);
  // Native clients and server-to-server requests may omit Origin. Modern browsers
  // identify cross-site requests even when Origin is absent.
  return !['cross-site', 'same-site'].includes(headers['sec-fetch-site']);
}

export function validBase64(value) {
  return typeof value === 'string' && value.length > 0 && value.length % 4 === 0
    && /^[A-Za-z0-9+/]+={0,2}$/.test(value);
}

export function isExpectedFileType(buffer, mimeType) {
  if (mimeType === 'application/pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (mimeType === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === 'image/webp') return buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return false;
}

export function validProfileImage(value) {
  if (value === null) return true;
  if (typeof value !== 'string' || value.length > 1000000) return false;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,/.exec(value);
  if (!match) return false;
  const encoded = value.slice(match[0].length);
  return validBase64(encoded) && isExpectedFileType(Buffer.from(encoded, 'base64'), match[1]);
}
