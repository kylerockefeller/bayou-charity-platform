import AdminGalleryView from './gallery-view';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export const dynamic = 'force-dynamic';

export default async function AdminGalleryPage() {
  const canCrop = await viewerCanCrop();
  return <AdminGalleryView canCrop={canCrop} />;
}
