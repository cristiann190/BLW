import type { WeeklyMenu } from '../types';

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeMenuToUrl(menu: WeeklyMenu): string {
  const payload = toBase64Url(JSON.stringify(menu));
  const url = new URL(window.location.href);
  url.hash = `menu=${payload}`;
  return url.toString();
}

export function decodeMenuFromHash(): WeeklyMenu | null {
  try {
    const hash = window.location.hash;
    if (!hash.startsWith('#menu=')) return null;
    const raw = hash.slice('#menu='.length);
    const parsed = JSON.parse(fromBase64Url(raw)) as WeeklyMenu;
    if (!parsed || !parsed.days || !parsed.weekId) return null;
    return { ...parsed, generatedBy: 'imported' };
  } catch {
    return null;
  }
}
