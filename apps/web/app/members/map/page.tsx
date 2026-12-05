import MapView from './map-view';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export const dynamic = 'force-dynamic';

export default async function MapPage() {
  const canCrop = await viewerCanCrop();
  return <MapView canCrop={canCrop} />;
}
