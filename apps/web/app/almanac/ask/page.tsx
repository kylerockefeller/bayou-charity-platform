import type { Metadata } from 'next';
import AskGuide from '@/components/almanac/AskGuide';
import PageBackground from '@/components/shared/PageBackground';

export const metadata: Metadata = {
  title: 'Ask the Bayou Guide | Bayou Charity',
  description: 'A public question box for coastal Louisiana fishing and Bayou Charity.',
  robots: { index: false, follow: false },
};

// Host gating lives in middleware (and on POST /api/ask). Calling headers()
// here makes this Next/OpenNext build prerender the page and crash.
export default function AskAlmanacPage() {
  return (
    <>
      <PageBackground page="about" />
      <main className="relative z-10 pt-24 pb-16 px-4">
        <AskGuide />
      </main>
    </>
  );
}
