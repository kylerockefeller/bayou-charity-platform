// Science and Technology — App Router Server Component
// Nav padding rule: interior page → pt-24
// Header nav is intentionally omitted; Support (/donate) links here.

import type { Metadata } from 'next';
import ScienceAndTechnology from '@/components/science';
import PageBackground from '@/components/shared/PageBackground';

export const metadata: Metadata = {
  title: 'Science and Technology — Bayou Charity',
  description:
    'Bayou Charity Science and Technology: the Myrtle Grove Tide & Weather Station at Camp Innisfree on Wilkinson Canal. Stage 1 funds live eyes, solar power, and a NAVD88 piling marker.',
  openGraph: {
    title: 'Science and Technology — Bayou Charity',
    description:
      'Follow the Myrtle Grove Tide & Weather Station build at Camp Innisfree: Stage 1 live camera and piling gauge, then Stage 2 research telemetry.',
    url: 'https://bayoucharity.org/science-and-technology',
    images: [
      {
        url: 'https://bayoucharity.org/images/myrtle-grove-stage-1-tidal-station-high-piling.jpg',
        width: 1280,
        height: 720,
        alt: 'Proposed Stage 1 Myrtle Grove station with solar panels, live camera, and a piling staff gauge on Wilkinson Canal',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Science and Technology — Bayou Charity',
    description:
      'Myrtle Grove Tide & Weather Station at Camp Innisfree on Wilkinson Canal.',
    images: ['https://bayoucharity.org/images/myrtle-grove-stage-1-tidal-station-high-piling.jpg'],
  },
};

export default function ScienceAndTechnologyPage() {
  return (
    <>
      <PageBackground page="science" />
      <main className="relative z-10 pt-24">
        <ScienceAndTechnology />
      </main>
    </>
  );
}
