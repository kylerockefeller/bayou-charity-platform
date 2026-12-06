// Looks up profiles.role from the session cookie. Callers pass the cookie
// header from the request. This file does not import next/headers: that
// import is compiled out of server pages in this app.

export async function viewerCanCropFromCookie(cookieHeader: string | null): Promise<boolean> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return false;
    const token = accessTokenFromCookie(cookieHeader);
    if (!token) return false;
    const userResponse = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
    });
    const user = await userResponse.json().catch(() => null);
    const userId = user && typeof user === 'object' && 'id' in user ? String(user.id) : '';
    if (!userResponse.ok || !userId) return false;
    const profileResponse = await fetch(
      `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=role`,
      { headers: { apikey: anonKey, Authorization: `Bearer ${token}` } },
    );
    const profiles = await profileResponse.json().catch(() => null);
    const role = Array.isArray(profiles) ? profiles[0]?.role : null;
    return role === 'admin';
  } catch {
    return false;
  }
}

function accessTokenFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';').flatMap((part) => {
    const index = part.indexOf('=');
    if (index < 1) return [];
    const name = part.slice(0, index).trim();
    let value = part.slice(index + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      return [];
    }
    return name ? [{ name, value }] : [];
  });
  const named = pairs.find((cookie) => cookie.name.startsWith('sb-') && cookie.name.includes('auth-token'));
  if (!named) return null;
  const key = named.name.replace(/\.\d+$/, '');
  let raw = pairs.find((cookie) => cookie.name === key)?.value ?? '';
  if (!raw) {
    const chunks: string[] = [];
    for (let i = 0; ; i += 1) {
      const chunk = pairs.find((cookie) => cookie.name === `${key}.${i}`);
      if (!chunk) break;
      chunks.push(chunk.value);
    }
    raw = chunks.join('');
  }
  if (raw.startsWith('base64-')) raw = decodeBase64Url(raw.slice('base64-'.length));
  try {
    const session = JSON.parse(raw) as { access_token?: unknown };
    return typeof session.access_token === 'string' ? session.access_token : null;
  } catch {
    return null;
  }
}

function decodeBase64Url(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
