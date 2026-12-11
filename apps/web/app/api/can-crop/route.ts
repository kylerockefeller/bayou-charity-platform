import { viewerCanCropFromCookie } from '@/lib/viewer-can-crop';

export const dynamic = 'force-dynamic';

// The crop buttons ask this before they render. The answer comes from
// profiles.role on the server. A signed-out visitor gets false, not an error.
export async function GET(request: Request) {
  const canCrop = await viewerCanCropFromCookie(request.headers.get('cookie'));
  return Response.json(
    { canCrop },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
