// Home page — App Router Server Component
// Nav padding rule: hero page → pt-0

import Home from '@/components/home';
import PageBackground from '@/components/shared/PageBackground';
import { loadBayouUploads } from '@/lib/youtube/load';

// The uploads feed is cached inside loadBayouUploads. This keeps the rest of
// the homepage on the same refresh window as the Atom feed.
export const revalidate = 1800;

export default async function HomePage() {
  const videos = await loadBayouUploads();
  return (
    <>
      <PageBackground page="home" />
      <main className="relative z-10 pt-0">
        <Home videos={videos} />
      </main>
    </>
  );
}
