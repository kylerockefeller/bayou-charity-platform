// Gallery page — App Router Server Component shell
// Nav padding rule: interior page → pt-24
// Interactive gallery (lightbox, upload, tabs) lives in Client Components below

import type { Metadata } from 'next';
import Gallery from '@/components/gallery';
import PageBackground from '@/components/shared/PageBackground';
import { viewerCanCrop } from '@/lib/viewer-can-crop';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Gallery — Bayou Charity',
  description: 'Life on the bayou — photos and videos from Bayou Charity club events, fishing trips, and community gatherings.',
};

export default async function GalleryPage() {
  const canCrop = await viewerCanCrop();
  return (
    <>
      <PageBackground page="gallery" />
      <main className="relative z-10 pt-24">
        <Gallery canCrop={canCrop} />
      </main>
    </>
  );
}
