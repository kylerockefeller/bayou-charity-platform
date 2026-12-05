import FeedView from './feed-view';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export const dynamic = 'force-dynamic';

export default async function FeedPage() {
  const canCrop = await viewerCanCrop();
  return <FeedView canCrop={canCrop} />;
}
