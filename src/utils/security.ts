export async function hashPinSha256(pin: string): Promise<string> {
  const clean = pin.replace(/\D/g, '').slice(0, 4);
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(`foco_panel_salt_v3:${clean}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash if subtle is unavailable in insecure contexts
  let h = 2166136261;
  const s = `foco_panel_salt_v3:${clean}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}
