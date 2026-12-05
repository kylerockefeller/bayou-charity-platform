import FeedView from './feed-view';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export default async function FeedPage() {
  const canCrop = await viewerCanCrop();
  return <FeedView canCrop={canCrop} />;
}
