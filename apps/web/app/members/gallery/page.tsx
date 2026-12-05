import GalleryView from './gallery-view';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export const dynamic = 'force-dynamic';

export default async function GalleryPage() {
  const canCrop = await viewerCanCrop();
  return <GalleryView canCrop={canCrop} />;
}
