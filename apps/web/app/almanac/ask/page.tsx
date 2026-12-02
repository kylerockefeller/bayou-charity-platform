import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import AskGuide from '@/components/almanac/AskGuide';
import PageBackground from '@/components/shared/PageBackground';
import { isStagingHostname } from '@/lib/staging-host';

export const metadata: Metadata = {
  title: 'Ask the Bayou Guide | Bayou Charity',
  description: 'A public question box for coastal Louisiana fishing and Bayou Charity.',
  robots: { index: false, follow: false },
};

export default async function AskAlmanacPage() {
  const headerList = await headers();
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host');
  // Same host gate as staging noindex. On bayoucharity.org this route does not exist.
  if (!isStagingHostname(host)) notFound();

  return (
    <>
      <PageBackground page="about" />
      <main className="relative z-10 pt-24 pb-16 px-4">
        <AskGuide />
      </main>
    </>
  );
}
