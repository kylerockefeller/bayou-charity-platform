import AdminGalleryView from './gallery-view';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export default async function AdminGalleryPage() {
  const canCrop = await viewerCanCrop();
  return <AdminGalleryView canCrop={canCrop} />;
}
