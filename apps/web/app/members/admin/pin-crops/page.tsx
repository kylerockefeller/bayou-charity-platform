import Link from 'next/link';
import { PinCropAdmin } from '@/components/members/PinCropAdmin';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export const dynamic = 'force-dynamic';

export default async function PinCropsPage() {
  const canCrop = await viewerCanCrop();
  return (
    <div className="space-y-4">
      <Link href="/members/admin" className="font-serif text-sm text-amber">Back to admin</Link>
      <PinCropAdmin canCrop={canCrop} />
    </div>
  );
}
