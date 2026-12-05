import MapView from './map-view';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export default async function MapPage() {
  const canCrop = await viewerCanCrop();
  return <MapView canCrop={canCrop} />;
}
