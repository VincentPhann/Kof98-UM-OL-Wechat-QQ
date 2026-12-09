// Shared in-memory decoder for server-protected data bundles
const _K = new TextEncoder().encode('kof98_cn_2026_key');

export function decodeBundlePayload(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i) ^ _K[i % _K.length];
  }
  return JSON.parse(new TextDecoder().decode(out));
}

export async function fetchBundle(name) {
  const res = await fetch(`/api/bundle?name=${encodeURIComponent(name)}`);
  if (!res.ok) return null;
  const json = await res.json();
  return json?.p ? decodeBundlePayload(json.p) : null;
}
