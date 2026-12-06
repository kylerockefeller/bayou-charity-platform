// Same gate as the other admin POST routes: JSON body, and Origin host
// must match the request host. A missing Origin is rejected.

export function adminPostRejection(request: Request): Response | null {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return Response.json({ error: 'Send the request as JSON.' }, { status: 415 });
  }
  const origin = request.headers.get('origin');
  if (!origin) return Response.json({ error: 'Open the site and try again.' }, { status: 403 });
  try {
    if (new URL(origin).host !== new URL(request.url).host) {
      return Response.json({ error: 'Open the site and try again.' }, { status: 403 });
    }
  } catch {
    return Response.json({ error: 'Open the site and try again.' }, { status: 403 });
  }
  return null;
}
